export type BlogPost = {
  slug: string;
  category: string;
  title: string;
  summary: string;
  sections: Array<{ heading: string; paragraphs: string[] }>;
  action: { href: string; label: string };
};

/** Editorial guides describe the shopping features available in ShopNest. */
export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'choosing-a-seller-offer',
    category: 'Shopping guide',
    title: 'How to choose a seller offer',
    summary:
      'A product can have several offers. Here is what to compare before you add one to your cart.',
    sections: [
      {
        heading: 'Start with the product details',
        paragraphs: [
          'Open the product page and check its description, specifications, photos and available variants. Make sure the size, model or other details match what you are looking for.',
        ],
      },
      {
        heading: 'Compare the available offers',
        paragraphs: [
          'The same product may be offered by more than one seller. Compare the seller name, current price, condition and stock shown for each offer.',
          'Choose the offer you want before adding the item to your cart. Your cart records that particular offer, so your choice of seller stays with the item.',
        ],
      },
      {
        heading: 'Review your cart before checkout',
        paragraphs: [
          'Check the seller, quantity and price for each item in your cart, then confirm the delivery details during checkout. Stock and prices can change, so use the current information shown as you shop.',
        ],
      },
    ],
    action: { href: '/shop', label: 'Find your next product' },
  },
  {
    slug: 'following-your-order',
    category: 'Orders & delivery',
    title: 'Keep up with your order, from purchase to delivery',
    summary:
      'Where to find progress updates, check seller deliveries and request an eligible return.',
    sections: [
      {
        heading: 'Keep your order details close',
        paragraphs: [
          'Sign in and open Your orders to find your purchases. Select an order to view its items, totals, delivery address and status history.',
        ],
      },
      {
        heading: 'Follow each seller’s progress',
        paragraphs: [
          'An order can contain items from different sellers. Their progress can differ, so check the delivery status shown with the relevant items as well as the overall order status.',
          'If an order is still pending, its details page includes a cancellation option. Once the order progresses, check the options currently shown for that purchase.',
        ],
      },
      {
        heading: 'After your item arrives',
        paragraphs: [
          'Delivered items may be eligible for a return. Open the order, find the item and use Request return when that option is available. Provide the requested details and check the order page for updates to the request.',
          'For a question about a particular purchase, contact ShopNest with the order number so the purchase can be identified.',
        ],
      },
    ],
    action: { href: '/orders', label: 'Open your orders' },
  },
  {
    slug: 'sharing-a-product-review',
    category: 'Customer reviews',
    title: 'What makes a product review helpful?',
    summary: 'Share the details you would have wanted to know before making the same purchase.',
    sections: [
      {
        heading: 'Review a product you have received',
        paragraphs: [
          'Reviews on ShopNest are linked to delivered purchases. Sign in with the account used for the order and open the product page. When you are eligible, the Reviews section includes a form for your rating, title and feedback.',
        ],
      },
      {
        heading: 'Be specific about your experience',
        paragraphs: [
          'Explain how you used the product and which details mattered to you. Fit, finish, ease of use and how closely the item matched its description can all help another shopper.',
          'Mention what worked well and what could be better. A short, clear title makes it easier for others to understand the main point of your review.',
        ],
      },
      {
        heading: 'Keep product feedback and order help separate',
        paragraphs: [
          'Use your review to describe the product itself. If you need help with a delivery, a return or an account issue, use the order details or Contact page so your question reaches the appropriate place.',
        ],
      },
    ],
    action: { href: '/reviews', label: 'Read customer reviews' },
  },
];

export function findBlogPost(slug: string) {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
