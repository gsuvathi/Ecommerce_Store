# Everyday Store — CodeAlpha Task 1

A beginner-friendly full-stack e-commerce application built for the CodeAlpha Full Stack Development internship. The project focuses on a simple shopping flow: browse products, add items to a cart, create an account, and place an order.

## Features
- Product listing with sample products seeded into MongoDB on first run
- Shopping cart saved in the browser
- User registration and login with hashed passwords
- JWT-protected checkout and order history
- Stock validation and order creation

## Tech stack
HTML, CSS, JavaScript, Node.js, Express.js, MongoDB, Mongoose, JWT and bcryptjs.

## Run locally
1. Install Node.js and MongoDB Community Server.
2. Run `npm install` in this folder.
3. Copy `.env.example` to `.env` and set a long random `JWT_SECRET`.
4. Make sure MongoDB is running.
5. Start with `npm run dev`.
6. Open http://localhost:5000.

## API routes
| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| GET | `/api/products` | List products |
| GET | `/api/products/:id` | Get one product |
| POST | `/api/orders` | Place an order (login required) |
| GET | `/api/orders/my` | View own orders (login required) |

## Project structure
```text
public/index.html
public/style.css
public/app.js
server.js
package.json
.env.example
.gitignore
README.md
```

## Notes
- This is a learning project, not a production payment system.
- Checkout records an order in MongoDB; it does not collect real payment details.
- Keep `.env` private and do not commit it to GitHub.
- Product illustrations use emoji to keep the project lightweight.

## Author
Suvathi G
