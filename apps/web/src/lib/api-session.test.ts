import { api } from './api';
import { useUserStore } from '@/store/user.store';

it('synchronizes browser identity after a successful existing session refresh', async () => {
  const original = global.fetch;
  const user = { id: 'buyer', email: 'fixture@example.invalid', role: 'CUSTOMER' as const, emailVerifiedAt: null };
  useUserStore.setState({ user: null });
  global.fetch = jest.fn()
    .mockResolvedValueOnce({ status: 401, ok: false })
    .mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({ data: { user } }) })
    .mockResolvedValueOnce({ status: 200, ok: true, json: async () => ({ data: [] }) });
  try {
    expect(await api.listWishlist()).toEqual([]);
    expect(useUserStore.getState().user).toEqual(user);
    expect(global.fetch).toHaveBeenNthCalledWith(2, '/api/auth/refresh', expect.objectContaining({ method: 'POST', credentials: 'include' }));
  } finally { global.fetch = original; useUserStore.setState({ user: null }); }
});
