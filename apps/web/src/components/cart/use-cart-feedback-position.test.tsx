import { fireEvent, render, renderHook } from '@testing-library/react';
import { useCartFeedbackPosition } from './use-cart-feedback-position';
import { CartLink } from '@/components/shop/nav/cart-link';

it('anchors below the cart and recalculates the available height when the header moves', () => {
  render(<CartLink count={0} onOpen={() => {}} />);
  const anchor = document.querySelector('[data-cart-preview-anchor]')!;
  const bounds = jest.spyOn(anchor, 'getBoundingClientRect');
  bounds.mockReturnValue({ bottom: 100, right: window.innerWidth - 24 } as DOMRect);
  const { result } = renderHook(useCartFeedbackPosition);
  expect(result.current).toEqual(
    expect.objectContaining({
      '--cart-preview-top': '112px',
      '--cart-preview-right': '24px',
      '--cart-preview-height': `${window.innerHeight - 128}px`,
    }),
  );
  bounds.mockReturnValue({ bottom: 72, right: window.innerWidth - 40 } as DOMRect);
  fireEvent.scroll(document);
  expect(result.current).toEqual(
    expect.objectContaining({
      '--cart-preview-top': '84px',
      '--cart-preview-right': '40px',
      '--cart-preview-height': `${window.innerHeight - 100}px`,
    }),
  );
  bounds.mockRestore();
});
