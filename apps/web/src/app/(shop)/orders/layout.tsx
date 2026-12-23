export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  // The persistent account sidebar is rendered by the shared shop layout.
  // Keep this segment layout transparent so switching account sections never remounts it.
  return children;
}
