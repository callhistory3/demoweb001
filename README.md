# ShopBazaar — Mobile-First Value E-Commerce Storefront & Admin Panel

A full-stack mobile-first Indian value-commerce platform built with **React + Vite**, **Node.js + Express**, and **SQLite (`node:sqlite`)**, complete with a rich 12-category product catalog and a full-featured **Admin Panel**.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Build frontend & start production server (API + Storefront on http://localhost:4000)
npm run build
npm start
```

Or run in hot-reload development mode (API on `:4000`, Vite client on `:5173`):

```bash
npm run dev
```

To reset and re-seed the SQLite database at any time:

```bash
npm run seed
```

## Storefront Features
- **Homepage (`/`, `/home`)**: Sticky header with live search, wishlist & cart counter, scrollable circular category strip, auto-sliding Hero Banner carousel, ticking Daily Deals countdown bar, multi-section product showcase (`Jackets`, `Combo Pairs`, `Dry Fruits & Grocery`, `Home & Kitchen`, `Smart Gadgets`, `Trending Across Categories`), dark footer, and fixed 5-tab mobile bottom navigation.
- **Categories (`/category`, `/category/:slug`)**: All 12 categories with magenta gradient promo banners, sorting, and product counts.
- **Product Detail Page (`/product/:slug`)**: Image gallery with zoom lightbox, size/color/trouser variant selectors, seller badge, *The Style Edit* description & highlights, apparel size chart, customer ratings & reviews (with helpful votes & live review submission), related products, and sticky *Add to Cart / Buy Now* action bar.
- **Slide-Over Cart Drawer & 4-Step Checkout (`/cart` → `/address` → `/payment` → `/summary/:orderCode`)**: Automatic 10% combo savings on 2+ items, coupon codes (`WELCOME10`, `SAVE100`, `WINTER15`), Standard Free vs Next Day Express delivery options, full Indian address validation, COD / Demo UPI / Demo Card checkout, and persistent SQLite order confirmation.
- **Order Tracking (`/order`)**: Live order lookup by Order ID (try `ORD-2026-1001`) or Mobile Number (try `9876543210`) with 5-stage visual progress tracker.
- **Wishlist (`/wishlist`)**, **Help Center & Support Tickets (`/help`)**, and **Account (`/account`)**.

## Admin Panel (`/admin`)
- **URL**: `http://localhost:4000/admin`
- **Default Login**:
  - **Email**: `admin@shopbazaar.com`
  - **Password**: `admin123`
- **Capabilities**:
  - **Dashboard**: Revenue, total/pending orders, active catalog counts, order status breakdown, category distribution bars, recent orders, low-stock watchlist.
  - **Products CRUD**: Add, edit, delete, price/MRP/auto-discount, variants (sizes, colors, trouser sizes), home section placement, and **direct image file upload**.
  - **Categories CRUD**: Add/edit/reorder categories and upload category icons.
  - **Orders Manager**: View complete order details and update live order & payment statuses (`Placed` → `Confirmed` → `Packed` → `Shipped` → `Delivered` / `Cancelled`).
  - **Banners & Hero**: Add, upload, reorder, enable/disable homepage carousel slides.
  - **Coupons & Offers**: Create and toggle `%` or flat `₹` discount codes.
  - **Reviews & Support Inbox**: Moderate reviews and reply/resolve customer support tickets.
  - **Store Settings**: Customize store name, brand color, taglines, shipping fee, combo discount %, daily deals timer, footer copyright, and admin password live.
