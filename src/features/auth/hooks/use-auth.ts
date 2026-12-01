import { useMutation } from '@tanstack/react-query';

import { unregisterPush } from '@/features/notifications/hooks/use-push';
import { queryClient } from '@/lib/query-client';
import { useAuthStore } from '@/stores/auth-store';

import { deleteMe, loginWithFirebase, updateMe } from '../api/auth-api';
import { deleteFirebaseUser, getFirebaseIdToken, signOutGoogle } from '../api/google-sign-in';

/** Nút "Đăng nhập bằng Google". Kết quả `false` khi người dùng tự hủy. */
export function useGoogleLogin() {
  return useMutation({
    mutationFn: async () => {
      const idToken = await getFirebaseIdToken();
      if (!idToken) return false;
      const { token, user, isNew } = await loginWithFirebase(idToken);
      await useAuthStore.getState().signIn(token, user, isNew);
      return true;
    },
  });
}

export function useUpdateProfile() {
  return useMutation({
    mutationFn: updateMe,
    onSuccess: (me) => useAuthStore.getState().setUser(me),
  });
}

/**
 * Xóa tài khoản (FR-AUTH-04): chọn lại tài khoản Google để xác nhận → server xóa → xóa tài khoản Firebase →
 * đăng xuất. Kết quả `false` khi người dùng đóng hộp chọn tài khoản.
 */
export function useDeleteAccount() {
  return useMutation({
    mutationFn: async () => {
      const idToken = await getFirebaseIdToken();
      if (!idToken) return false;
      await deleteMe(idToken);
      await deleteFirebaseUser();
      await signOut();
      return true;
    },
  });
}

export async function signOut() {
  await unregisterPush(); // còn JWT: gỡ push token của máy này trước
  await signOutGoogle();
  queryClient.clear();
  await useAuthStore.getState().signOut();
}
