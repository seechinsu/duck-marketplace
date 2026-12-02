import { UserProfile } from '@clerk/nextjs';
import { auth } from '@clerk/nextjs/server';

export default async function UserProfilePage() {
  await auth.protect();

  return (
    <div className="flex items-center justify-center py-12">
      <UserProfile path="/user-profile" routing="path" />
    </div>
  );
}
