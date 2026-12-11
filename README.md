# Wiremit Transfer Service

A REST API for managing customer money transfers to saved recipients. The service validates customer and recipient relationships, calculates transfer fees, stores transfer records and supports cancellation of pending transfers.

## 1. Technology Stack

- Node.js 22
- TypeScript
- Express.js
- PostgreSQL 16
- Docker and Docker Compose
- Vitest
- Zod

## 2. Features

- Customer and recipient validation.
- Transfer creation with automatic fee calculation.
- Minimum transfer fee of USD 2.00 or 3% of the transfer amount, whichever is greater.
- Transfer amounts between USD 10.00 and USD 1,000.00.
- Transfer retrieval by ID.
- Cancellation of pending transfers.
- Customer transfer history with optional status filtering.
- PostgreSQL persistence and relational constraints.
- Automated tests.
- Docker containerisation.
- GitHub Actions CI workflow.

## 3. Project Structure

wiremit-transfer-service/
|-- .github/
|   |-- workflows/
|       |-- ci.yml
|-- databases/
|   |-- schema.sql
|   |-- seed.sql
|   |-- queries.sql
|-- src/
|   |-- config/
|   |   |-- database.ts
|   |-- routes/
|   |   |-- transfers.routes.ts
|   |-- services/
|   |   |-- fee.service.ts
|   |-- app.ts
|   |-- index.ts
|-- tests/
|   |-- fee.test.ts
|   |-- transfers.routes.test.ts
|-- .env.example
|-- .gitignore
|-- Dockerfile
|-- docker-compose.yml
|-- package.json
|-- package-lock.json
|-- tsconfig.json
|-- vitest.config.ts
|-- README.md

## 4. Prerequisites

To run the application, you need:

- Node.js 22 or later.
- npm.
- Docker Desktop with Docker Compose.

## 5. Environment Configuration

Create a `.env` file in the project root using `.env.example` as a reference.

Required environment variables:

```env
PORT=3000
POSTGRES_PASSWORD=your_database_password
DATABASE_URL=postgresql://wiremit_user:your_database_password@localhost:5433/wiremit_db
```

Replace the example password with your own database password.

The `DATABASE_URL` shown above is for running the API directly on your computer. When using Docker Compose, the API connects to the database using the internal Docker service hostname.

Never commit `.env` or real credentials to version control.

## 6. Running with Docker Compose

Docker Compose is the recommended way to start the complete application.

Start the services:

```bash
docker compose up -d --build
```

This starts:

| Service | Description | Port |
|---|---|---|
| API | Wiremit Transfer Service | 3000 |
| Database | PostgreSQL | 5433 |

Docker Compose waits for the database health check before starting the API.

The database schema and sample data are loaded through:

- `databases/schema.sql`
- `databases/seed.sql`

**Important:** PostgreSQL initialization scripts run only when the database data directory is first initialized. If the database volume already exists, changing these scripts will not automatically reapply them.

Check container status:

```bash
docker compose ps
```

View API logs:

```bash
docker compose logs -f api
```

Stop the services:

```bash
docker compose down
```

Stopping the services this way preserves the database volume.

## 7. Running Locally Without Docker

Ensure PostgreSQL is running and the database has been created and initialized.

Install dependencies:

```bash
npm ci
```

Configure the PostgreSQL connection in `.env`, using a valid `DATABASE_URL`.

Start the development server:

```bash
npm run dev
```

Build the application:

```bash
npm run build
```

Start the production build:

```bash
npm start
```

## 8. API Documentation

All API routes use the `/api` prefix.

### 8.1 Health Check

**GET** `/api/health`

Checks whether the API can communicate with PostgreSQL.

Successful response:

```json
{
  "status": "ok"
}
```

Returns HTTP 503 if the database is unavailable.

### 8.2 Create a Transfer

**POST** `/api/transfers`

Example request:

```json
{
  "customerId": 1,
  "recipientId": 1,
  "amount": 100
}
```

The API:

1. Validates the request.
2. Checks that the customer exists.
3. Checks that the recipient belongs to the customer.
4. Calculates the transfer fee and total.
5. Creates the transfer with `PENDING` status.

Example calculation:

| Description | Amount |
|---|---:|
| Transfer amount | USD 100.00 |
| Transfer fee | USD 3.00 |
| Total | USD 103.00 |

Successful response: HTTP 201.

Invalid input or an invalid customer-recipient relationship returns HTTP 400.

### 8.3 Retrieve a Transfer

**GET** `/api/transfers/{id}`

Returns a transfer by its ID.

- HTTP 200: Transfer found.
- HTTP 400: Invalid transfer ID.
- HTTP 404: Transfer does not exist.

### 8.4 Cancel a Transfer

**PATCH** `/api/transfers/{id}/cancel`

Cancels a transfer only when its current status is `PENDING`.

- HTTP 200: Transfer successfully cancelled.
- HTTP 404: Transfer does not exist.
- HTTP 409: Transfer is not pending and cannot be cancelled.

### 8.5 List Customer Transfers

**GET** `/api/customers/{id}/transfers`

Returns a customer's transfers in descending creation-date order.

Optional status filtering:

```text
/api/customers/1/transfers?status=PENDING
```

Supported statuses:

- `PENDING`
- `PAID`
- `FAILED`
- `CANCELLED`

## 9. Transfer Fee Calculation

The transfer fee is calculated as 3% of the transfer amount, subject to a minimum fee of USD 2.00.

Formula:

```text
Fee = MAX(3% × Transfer Amount, USD 2.00)

Total = Transfer Amount + Fee
```

The permitted transfer amount is between USD 10.00 and USD 1,000.00.

Examples:

| Transfer Amount | Fee | Total |
|---:|---:|---:|
| $10.00 | $2.00 | $12.00 |
| $50.00 | $2.00 | $52.00 |
| $66.67 | $2.00 | $68.67 |
| $100.00 | $3.00 | $103.00 |
| $1,000.00 | $30.00 | $1,030.00 |

The fee calculation uses integer cents to minimise floating-point rounding errors.

## 10. Database Design

The application uses PostgreSQL and three main tables:

- `customers`
- `recipients`
- `transfers`

The database schema includes primary keys, foreign keys, unique constraints, validation checks and indexes.

A recipient belongs to one customer. The database enforces the customer-recipient relationship when a transfer is created.

Sample data is provided in `databases/seed.sql`.

Additional SQL queries are provided in `databases/queries.sql`:

1. Retrieve pending transfers older than one hour, including customer and recipient names.
2. Calculate monthly transfer amounts and fees grouped by customer.
3. Identify customers who have never sent a transfer.

## 11. Automated Tests and Continuous Integration

Run automated tests:

```bash
npm test
```

Build the application:

```bash
npm run build
```

The test suite covers fee calculations and API endpoint behaviour, including invalid transfer input and missing transfers.

GitHub Actions is configured in `.github/workflows/ci.yml`.

On every push and pull request, the workflow:

1. Checks out the repository.
2. Sets up Node.js 22.
3. Installs dependencies using `npm ci`.
4. Runs automated tests.
5. Builds the TypeScript application.

## 12. Design Decisions

- TypeScript provides static type checking.
- Zod validates incoming transfer requests.
- PostgreSQL foreign keys and constraints protect relational data integrity.
- Database transactions are used when creating and cancelling transfers.
- Fee calculations use integer cents to minimise floating-point rounding errors.
- Docker Compose provides a consistent application and database environment.
- Environment variables keep database credentials outside the application source code.

## 13. Assumptions and Limitations

- Transfer amounts and fees are denominated in USD.
- A recipient must belong to the customer initiating the transfer.
- Newly created transfers begin with `PENDING` status.
- Only pending transfers can be cancelled.
- The implementation does not integrate with an external payment processor.
- Authentication and authorisation are not implemented.
- Database initialization scripts are intended for initial database setup.

## 14. Future Improvements

With additional development time, I would:

- Implement authentication and role-based access control.
- Integrate an external payment processing service.
- Introduce structured logging and centralised error handling.
- Expand automated tests to cover all API endpoints and database failure scenarios.
- Add API documentation using OpenAPI/Swagger.
- Implement database migrations and backup procedures.
- Introduce monitoring and production deployment configurations.

## 15. Development Focus

The implementation focuses on backend engineering, relational database design, REST API development, automated testing and containerisation.

The objective was to develop a functional and maintainable transfer service while demonstrating practical understanding of backend development and deployment.