import { useMutation, useQuery } from '@tanstack/react-query';

import { queryClient } from '@/lib/query-client';
import type { GeoPoint } from '@/types/api';

import { createTag, deleteTag, getTag, listTags, scanTag } from '../api/tags-api';

export const tagKeys = {
  all: ['tags'] as const,
  detail: (id: string) => ['tags', id] as const,
};

export function useTags() {
  return useQuery({ queryKey: tagKeys.all, queryFn: listTags });
}

export function useTag(id: string) {
  return useQuery({ queryKey: tagKeys.detail(id), queryFn: () => getTag(id) });
}

export function useCreateTag() {
  return useMutation({
    mutationFn: createTag,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tagKeys.all }),
  });
}

export function useDeleteTag() {
  return useMutation({
    mutationFn: deleteTag,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tagKeys.all }),
  });
}

export function useScanTag() {
  return useMutation({
    mutationFn: (v: { code: string; message: string; location: GeoPoint | null }) =>
      scanTag(v.code, v.message, v.location),
  });
}
