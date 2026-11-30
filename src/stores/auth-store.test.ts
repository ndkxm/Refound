import { useAuthStore } from './auth-store';
import { useDraftStore } from './draft-store';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

describe('signOut', () => {
  it('xóa bản nháp đăng tin để người sau trên cùng máy không thấy', async () => {
    useDraftStore.getState().save('found', { question: 'Hộp có dán gì?', answer: 'Hình mèo' });
    useDraftStore.getState().save('lost', { description: 'Tai nghe trắng' });

    await useAuthStore.getState().signOut();

    expect(useDraftStore.getState().drafts).toEqual({});
    expect(useAuthStore.getState().status).toBe('signedOut');
  });
});
