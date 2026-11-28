# Azure Las Piñas Real Estate Listing and Inquiry System

ITEC 116 backend prototype by Shaina May Yusores, BSIT 4A. Visitors browse listings and filter by bedroom count or search by name and location. Signed-in users submit inquiries. Assigned agents manage inquiries for their listings. Administrators maintain properties, categories, and agent records.

The API uses NestJS 11, TypeORM 0.3, MySQL 8.4, bcrypt, and JWT. The Postman collection runs in Postman or through Newman.

## Run on Windows with the local MySQL ZIP

Use Node.js 20 or later and PowerShell. Extract the MySQL Windows x64 ZIP into `.local` so the server binary is at `.local/mysql-<version>-winx64/bin/mysqld.exe`. The setup command binds MySQL to loopback port 3307 and creates an ignored `.env` with generated local credentials.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/setup-local-mysql.ps1
npm.cmd ci
npm.cmd run build
npm.cmd run db:setup
npm.cmd run db:seed
npm.cmd run start:dev
```

On later runs, start the same local database with `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/setup-local-mysql.ps1 -StartOnly` and run `npm.cmd run start:dev`.

## Run with an existing MySQL server

Create an empty MySQL schema named `property_listing` and a dedicated MySQL account with access to it. Copy `.env.example` to `.env`, fill in the connection and admin settings, and set a random JWT secret of at least 32 bytes. The admin password requires at least 12 characters and at most 72 UTF-8 bytes. Run the npm commands above. Either run `db:setup` to build the empty schema from entities or import [the MySQL export](submission/property_listing.sql) after selecting the empty database. The export contains schema definitions. `db:seed` provisions the admin with a bcrypt hash using your local settings.

The API listens on `http://127.0.0.1:3000/api/v1`. The collection's full default run expects `GOOGLE_CLIENT_ID` to be blank. To enable optional Google Sign-In, configure your Google web client ID and send a Google ID token from a trusted client as JSON to `POST /api/v1/auth/google`. That route exchanges verified Google identity for the same application JWT. Enable HTTPS at a reverse proxy when deploying beyond loopback. The API stores image URLs, including URLs from external storage providers.

## Test and present

- Run `npm.cmd run test:api` in a second terminal, or import the [Postman collection](submission/Property-API.postman_collection.json) into Postman, set local collection values for `adminEmail` and `adminPassword` using your ignored `.env`, and run the folders in order. Keep the password and generated tokens local.
- Use folders 01 through 03 to prepare fixtures, followed by folder 04 for the property CRUD demo. The full run also keeps a separate synthetic listing and inquiry for the database walkthrough.
- See the [recording guide](submission/Demo-Guide.md) for the required video order and source files to open.

## Source layout

- `src/app.module.ts` wires the application and Nest feature modules.
- `src/auth.ts` handles registration, login, token issuance, and route authorization.
- `src/resources.controller.ts` defines the HTTP routes.
- `src/resources.service.ts` handles ownership checks, business rules, and repository operations.
- `src/entities.ts` maps MySQL tables, foreign keys, and column types.
- `src/dto.ts` validates request bodies and query parameters.


## Project documents

- [Final Project Documentation (PDF)](submission/Final-Project-Documentation.pdf)
- [Week 17 presentation (PowerPoint)](submission/Week-17-Presentation.pptx)
