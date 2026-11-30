import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('returns an empty string when called with no arguments', () => {
    expect(cn()).toBe('');
  });

  it('joins multiple class names with spaces', () => {
    expect(cn('foo', 'bar', 'baz')).toBe('foo bar baz');
  });

  it('flattens nested arrays of class names', () => {
    expect(cn(['foo', 'bar'], ['baz', ['qux']])).toBe('foo bar baz qux');
  });

  it('drops falsy values', () => {
    expect(cn('foo', false, null, undefined, '', 0, 'bar')).toBe('foo bar');
  });

  it('supports conditional expressions', () => {
    function withState(isActive: boolean, isDisabled: boolean) {
      return cn('base', isActive && 'active', isDisabled && 'disabled');
    }

    expect(withState(true, false)).toBe('base active');
    expect(withState(false, true)).toBe('base disabled');
    expect(withState(false, false)).toBe('base');
  });

  it('supports conditional object syntax', () => {
    const classes = {
      flex: true,
      hidden: false,
      'items-center': 1,
      'justify-between': 0,
      'gap-2': 'yes',
      'p-4': '',
      'm-2': null,
      'w-full': undefined,
    };

    expect(cn(classes)).toBe('flex items-center gap-2');
  });

  it('combines strings and conditional objects', () => {
    expect(cn('px-2', { 'px-4': true, 'py-2': true, 'text-sm': false })).toBe('px-4 py-2');
  });

  it('resolves conflicting Tailwind utility classes in favor of the last one', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
    expect(cn('px-4', 'px-2')).toBe('px-2');
    expect(cn('bg-red-500', 'bg-blue-500')).toBe('bg-blue-500');
  });

  it('preserves non-conflicting classes when resolving conflicts', () => {
    const base = 'px-2 py-1';
    expect(cn(base, 'px-4')).toBe('py-1 px-4');
  });

  it('handles shorthand and directional spacing conflicts', () => {
    expect(cn('p-2', 'px-4')).toBe('p-2 px-4');
    expect(cn('px-4', 'p-2')).toBe('p-2');
  });

  it('keeps distinct Tailwind utility groups that share a prefix', () => {
    expect(cn('text-sm', 'text-red-500')).toBe('text-sm text-red-500');
    const merged = cn('text-sm', 'text-red-500', 'text-lg', 'text-blue-500');
    expect(merged).toBe('text-lg text-blue-500');
  });

  it('resolves conflicts per variant modifier independently', () => {
    expect(cn('hover:bg-red-500', 'hover:bg-blue-500')).toBe('hover:bg-blue-500');
    expect(cn('bg-red-500', 'hover:bg-blue-500')).toBe('bg-red-500 hover:bg-blue-500');
    expect(cn('md:px-2', 'md:px-4')).toBe('md:px-4');
    expect(cn('px-2', 'md:px-4')).toBe('px-2 md:px-4');
  });

  it('resolves conflicts with arbitrary values', () => {
    expect(cn('w-4', 'w-[100px]')).toBe('w-[100px]');
    expect(cn('w-[100px]', 'w-4')).toBe('w-4');
  });
});
