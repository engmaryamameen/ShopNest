import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProfileForm } from './profile-form';
import { api } from '@/lib/api';

const notify = jest.fn();
const refresh = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
jest.mock('@/components/ui/toast', () => ({ useToast: () => notify }));
jest.mock('@/lib/api', () => ({ api: { updateProfile: jest.fn(), uploadProfilePhoto: jest.fn() }, ApiError: class ApiError extends Error {} }));
beforeEach(() => jest.clearAllMocks());
function setup() { render(<ProfileForm fullName="Test Customer" phone={null} avatarUrl={null} email="customer@example.test" verified />); }

test('saves updated name and phone', async () => {
  jest.mocked(api.updateProfile).mockResolvedValue({} as Awaited<ReturnType<typeof api.updateProfile>>);
  setup();
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Updated Customer' } });
  fireEvent.change(screen.getByLabelText(/Phone number/), { target: { value: '+923001234567' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  await waitFor(() => expect(api.updateProfile).toHaveBeenCalledWith({ fullName: 'Updated Customer', phone: '+923001234567' }));
  expect(notify).toHaveBeenCalledWith(expect.objectContaining({ title: 'Profile updated' }));
});

test('rejects an unsupported photo with a toast before uploading', () => {
  setup();
  fireEvent.change(screen.getByLabelText('Choose profile photo'), { target: { files: [new File(['x'], 'test.txt', { type: 'text/plain' })] } });
  expect(api.uploadProfilePhoto).not.toHaveBeenCalled();
  expect(notify).toHaveBeenCalledWith(expect.objectContaining({ title: 'Unsupported photo format' }));
});
