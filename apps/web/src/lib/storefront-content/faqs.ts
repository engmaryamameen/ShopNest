export type FaqGroup = {
  id: string;
  title: string;
  questions: Array<{
    id: string;
    question: string;
    answer: string;
    link: { href: string; label: string };
  }>;
};

export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: 'shopping',
    title: 'Shopping with ShopNest',
    questions: [
      {
        id: 'find-products',
        question: 'How do I find a product?',
        answer:
          'Search by name in the header, browse a department or choose a brand. Selecting a category also includes products in its subcategories.',
        link: { href: '/shop', label: 'Explore products' },
      },
      {
        id: 'seller-offers',
        question: 'Can a product have more than one seller?',
        answer:
          'Yes. A product can have several seller offers. Open the product page to compare the available sellers, prices, condition and stock before choosing an offer.',
        link: { href: '/blog/choosing-a-seller-offer', label: 'How to compare offers' },
      },
    ],
  },
  {
    id: 'orders',
    title: 'Orders & returns',
    questions: [
      {
        id: 'track-order',
        question: 'Where can I follow my order?',
        answer:
          'Sign in and open Your orders. Choose an order to see its current status, items and status history. Items from different sellers can have different delivery progress.',
        link: { href: '/orders', label: 'Go to your orders' },
      },
      {
        id: 'cancel-order',
        question: 'Can I cancel an order?',
        answer:
          'Orders that are still pending have a cancellation option on their order details page. Open the order to check whether that option is available.',
        link: { href: '/orders', label: 'View your orders' },
      },
      {
        id: 'request-return',
        question: 'How do I request a return?',
        answer:
          'Open a delivered order and find the item you want to return. If it is eligible, select Request return and provide the requested details. You can follow the return status on the same order page.',
        link: { href: '/blog/following-your-order', label: 'Order and return guide' },
      },
    ],
  },
  {
    id: 'account',
    title: 'Your account & help',
    questions: [
      {
        id: 'delivery-addresses',
        question: 'Where do I manage delivery addresses?',
        answer:
          'Sign in and open Delivery addresses to add or edit saved addresses. You can also open the delivery selector in the header to choose your shopping location.',
        link: { href: '/account/addresses', label: 'Manage delivery addresses' },
      },
      {
        id: 'write-review',
        question: 'Who can write a product review?',
        answer:
          'Customers can review a product after a purchased item has been delivered. Sign in to the account used for the purchase and open the product page. If you are eligible, a review form appears in its Reviews section. Each customer can review a product once.',
        link: { href: '/blog/sharing-a-product-review', label: 'Writing a helpful review' },
      },
      {
        id: 'contact',
        question: 'How do I get in touch?',
        answer:
          'Our Contact page has the support email and links to order and account help. If your question concerns a purchase, include its order number in your email.',
        link: { href: '/contact', label: 'Contact ShopNest' },
      },
    ],
  },
];
