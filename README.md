# food-ordering-frontend
Food Ordering (working title): frontend
The website for the Food Ordering app: customers find restaurants near them, order, pay and follow a live delivery countdown. Restaurant owners and admins have their own pages.

This repo is the frontend (React + TypeScript). The API lives in food-ordering-backend, whose README has the full customer journey and the known limitations.

Pages
Page	Who	What it does
Home	anyone	postcode search with suggestions (or browser location), restaurants near me, cuisine filter
Restaurant menu	anyone	dishes with photos, sizes, diet and halal badges, filters, Add to cart
Sign up and Log in	anyone	email or Google; after logging in you go back to where you were
Profile	customer	name, phone and delivery address; log out
Cart	customer	quantities, sizes, one restaurant at a time
Checkout	customer	address, price breakup, test payment
My orders	customer	status steps and the live delivery countdown; rate a delivered order
Owner dashboard	restaurant owner	my restaurants, my menu and prices, dish photo upload
Admin	admin	approve or reject restaurants and dishes, set the platform fees
How it is built
React + TypeScript, built with Vite, with React Router for the pages
Login and cart details shared across pages with React Context
Works on a phone screen as well as a laptop
Sprints
Sprint	Pages	Dates
1	app layout and navbar, Home, menu, sign up and log in, profile	9 to 16 Dec 2026
2	cart, checkout, My orders with countdown, search and filters, ratings	17 to 24 Dec 2026
3	owner dashboard, admin page	4 to 5 Jan 2027
Every page is a GitHub issue with acceptance criteria and a sprint milestone: see the issues.

Where it runs
While it is being built: on the developer's laptop with the Vite dev server, talking to the local backend.
Final version: built with npm run build and served from AWS, talking to the backend on EC2.
