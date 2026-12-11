# SnackTrack: the website

_Every restaurant, every cuisine, tracked to your door._

This is the SnackTrack website, where people order quick food and snacks. Customers find restaurants near them, choose their dishes, pay and watch a live countdown until their food arrives. Restaurant owners and admins get their own pages too.

The behind-the-scenes part (the API and database) is in [food-ordering-backend](https://github.com/DinHasnaad/food-ordering-backend). Its README has the full customer journey and the known limitations.

## What you can do on the website

**As a customer**

- Type your postcode (or let the browser find you) and see restaurants that deliver to you
- Look through menus, pick a size and spot Vegetarian, Vegan, Halal and Non-halal dishes at a glance
- See the allergens in every dish and hide anything you can't eat (for example nuts, seafood or egg)
- Browse freely, and only sign up or log in when you are ready to order
- Check out with a clear breakdown of what you are paying
- Watch a live countdown on My orders until your food arrives
- Rate the restaurant afterwards

**As a restaurant owner**

- Add your restaurants, menus, prices, prep times, allergens and dish photos

**As an admin**

- Approve new restaurants and dishes, and set the platform fees

## Built with

React and TypeScript. It works on a phone as well as a laptop.

## When each part is ready

| Sprint | What will be ready                                                                                 | Dates                     |
| ------ | -------------------------------------------------------------------------------------------------- | ------------------------- |
| 1      | Home page, menus, sign up, log in and profile                                                      | 9 to 16 Dec 2026          |
| 2      | Cart, checkout, My orders with the countdown, search, filters (diet, halal, allergens) and ratings | 17 to 24 Dec 2026         |
| 3      | Restaurant owner and admin pages                                                                   | 25 Dec 2026 to 5 Jan 2027 |

Progress is tracked in the [issues](https://github.com/DinHasnaad/food-ordering-frontend/issues).

## Where it runs

## How to run it on your laptop

1. Install [Node.js](https://nodejs.org) (version 20 or newer).
2. Open a terminal in this folder and install the packages:
   ```
   npm install
   ```
3. Copy `.env.example` to a new file called `.env`. It holds the backend's address.
4. Start the website:
   ```
   npm run dev
   ```
5. Open http://localhost:5173 in your browser.

## Customer journey (screenshots)

These are design mockups of how SnackTrack will look. The real pages are built in Sprints 1 to 3.

### 1. Browse without an account

![Home page](docs/screenshots/01-home-browse.png)
Postcode at the top, quick categories (crisps, cold drinks, wraps, toasties, noodle pots), the fastest dishes near you, and restaurants with rating, prep time, distance and delivery fee.

### 2. Pick a restaurant and filter the menu

![Menu](docs/screenshots/02-menu-filters-sizes.png)
Every dish shows its prep time, diet and halal labels, allergens and sizes. Filters hide dishes by diet, halal or any of the 14 UK allergens.

### 2b. New customers sign up

![Sign up](docs/screenshots/03a-sign-up.png)

Full name, email, UK mobile and a strong password. Each box shows a clear message if it is wrong, and an email can only be used once. This page is already built and connected to the backend.

### 3. Log in only when you check out

![Log in](docs/screenshots/03-login-to-checkout.png)
The cart is kept while you log in (email and password, or Google), then you go straight back to it.

### 4. Cart with quick add-ons

![Cart](docs/screenshots/04-cart-add-ons.png)
Change sizes and quantities. Grab-and-go add-ons (crisps, drinks, cookies) are ready now, so they never slow the order down.

### 5. Checkout and price breakup

![Checkout](docs/screenshots/05-checkout-price-breakup.png)
Postcode suggestions, then house number and street. Test card payment only (no cash on delivery). The total is broken into items, service fee, delivery fee and any weather surcharge.

### 6. Order confirmed and the countdown starts

![Order confirmed](docs/screenshots/06-order-confirmed-countdown.png)
The countdown is the longest prep time in the order + 5 min rider pickup + ride time.

### 7. Track it in My orders

![My orders](docs/screenshots/07-my-orders-out-for-delivery.png)
Status moves Paid, Preparing, Out for delivery, Delivered, with live notifications.

### 8. Rate the restaurant

![Rate your order](docs/screenshots/08-rate-your-order.png)
After delivery you give 1 to 5 stars and a short review, shown on the restaurant page.
