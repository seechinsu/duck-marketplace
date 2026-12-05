# Deploy the production image to AWS ECS

`Dockerfile.prod` packages the Next.js standalone server. `Dockerfile` and
`docker compose up` are still for local development. ECR, ECS services and the
release pipeline are provisioned separately.

## Build one image per environment

Next inlines `NEXT_PUBLIC_*` settings into the build. Changing them in an ECS task
cannot change the client bundle. Build a separate image for each environment
with that environment's Clerk publishable key. The four routing args are optional;
export them in the build shell if the environment overrides Clerk routing.

```bash
# Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY to the target's public key before building.
docker buildx build --platform linux/amd64 --load \
  -f Dockerfile.prod --target runner -t duck-marketplace:prod \
  --build-arg NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY \
  --build-arg NEXT_PUBLIC_CLERK_SIGN_IN_URL \
  --build-arg NEXT_PUBLIC_CLERK_SIGN_UP_URL \
  --build-arg NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL \
  --build-arg NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL .
```

Use `--platform linux/amd64` for ECS `X86_64` or `--platform linux/arm64` for
`ARM64` (Linux in both cases). Use the same architecture for the build and task:
standalone output includes platform-specific files such as `sharp`. Prisma's
PostgreSQL WASM query compiler and `adapter-pg` ship with the standalone output;
no separate Prisma native query engine or client generation is needed at runtime.

`runner` runs Bun 1.4.5. For the Node 26 rollback, rerun the build
with `--target node-runner` and a distinct tag, then deploy that image instead. Only
public values are build arguments; `SKIP_ENV_VALIDATION=1` is scoped to the
Next build. Don't pass server secrets as build arguments or copy env files into
an image.

## Configure the web task

Both targets run as non-root with `NODE_ENV=production`, `HOSTNAME=0.0.0.0`, and
`PORT=3000`. Map the container's TCP port 3000 and configure `awslogs` for stdout
and stderr in CloudWatch.

Runtime configuration (see [`src/env.ts`](../src/env.ts)):

| Variable | ECS configuration |
| --- | --- |
| `DATABASE_URL` | Required. Inject the PostgreSQL connection URL from Secrets Manager or SSM. |
| `CLERK_SECRET_KEY` | Required. Inject the Clerk secret for this environment from Secrets Manager or SSM. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Required public configuration. Supply the same value used at build time. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | Optional. If configured, use the same values at build and runtime. |
| `CLERK_WEBHOOK_SIGNING_SECRET` | Set via Secrets Manager or SSM if using the Clerk user-sync webhook. |
| `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL` | Optional; set both when using SendGrid. Inject the API key as a secret. |
| `AWS_REGION`, `AWS_S3_BUCKET` | Image uploads use the configured bucket. Region defaults to `us-east-1` if unset. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Leave unset on ECS; grant S3 permissions via the task role instead. |

Use the ECS container definition's `secrets` entries for secret references and
allow the task execution role to read them. Use ordinary `environment` entries
for non-secret configuration. Leave `SKIP_ENV_VALIDATION` unset at runtime.

## Health checks and shutdown

- **Container:** `GET /api/health` on localhost port 3000 must return HTTP 200.
  This probe skips Clerk and does not use the database; a database outage is not
  a reason to restart the web process. Docker checks this by default; configure
  it explicitly in the ECS task definition (ECS does not use the image's
  `HEALTHCHECK` automatically).
- **ALB:** health-check `/api/health` on the traffic port, with success code `200`.
  `GET /api/health?ready=1` is a separate readiness probe for release checks or
  DB-aware routing. It returns 200 after `SELECT 1` succeeds or 503 on failure.
  If you use readiness for ALB health, a shared DB outage can make every target
  unhealthy and trigger ECS task replacements.

Example fields for the Bun container definition (use `node` instead of `bun`
in `command` for the rollback image):

```json
{
  "healthCheck": {
    "command": ["CMD", "bun", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health', { redirect: 'manual' }).then(r => process.exit(r.status === 200 ? 0 : 1)).catch(() => process.exit(1))"],
    "interval": 30,
    "timeout": 5,
    "retries": 3,
    "startPeriod": 20
  },
  "stopTimeout": 30
}
```

The exec-form command runs `server.js` directly as PID 1. Next standalone's
built-in `SIGTERM` handler stops accepting connections, lets pending requests
finish and shuts down on Bun and Node (exit status 143). It does not need a shell
wrapper or a custom handler. Leave `NEXT_MANUAL_SIG_HANDLE` unset. The images
use `STOPSIGNAL SIGTERM`; give ECS at least 30 seconds before `SIGKILL` and tune
`stopTimeout` and ALB deregistration delay for the longest expected requests.
For local stops, use `docker stop --time 30 <container>`.

## Apply migrations once per release

The web runners intentionally do not include the Prisma CLI. Build a matching
`migrator` image from the same commit and for the same task architecture:

```bash
docker buildx build --platform linux/amd64 --load \
  -f Dockerfile.prod --target migrator -t duck-marketplace:migrate .
```

Run that image as a **one-off ECS task** with network access to PostgreSQL and
`DATABASE_URL` injected as a runtime secret. Use a database role allowed to
apply migrations. The default command is `bunx --bun prisma migrate deploy`:
it applies the committed migrations and exits. Check the exit status and logs,
and roll out the web service only after it succeeds. Do not run migrations at
web startup or use `migrate dev`, `migrate reset`, or `db push` on production data.
