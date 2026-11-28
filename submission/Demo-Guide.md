# Week 17 demo and recording

Target 7 minutes. Record your screen in OBS and narrate in your own voice. Arrange Postman, the source editor, and a terminal before recording. Keep the admin password hidden and use a local test token.

## 0:00–0:45 · Start the backend

Start the local MySQL server before recording. Start recording, run `npm.cmd run start:dev`, and show Nest startup and the mapped API routes.

## 0:45–1:30 · Obtain a JWT in Postman

Set the local collection variables once. Send **admin login** from folder 01. Point out the response status, the presence of a bearer JWT, and the 3600-second lifetime. Use the test scripts to set the token variable. Prepare the remaining requests from folders 01–03 before the recording and keep their agent and type IDs, or run them now to create the required fixtures.

## 1:30–3:00 · Run a property CRUD sequence

Send the five requests in **04 Demo property CRUD** individually. Show creation (201), the same listing returned by ID (200), the price update (200), deletion (204), and a final lookup of that ID (404). Read the generated property ID aloud so it can be checked in MySQL later.

## 3:00–5:30 · Trace the create request through the code

1. Postman sends JSON and a bearer header to `POST /api/v1/properties`.
2. In `src/auth.ts`, show `AccessGuard`. It verifies the JWT and reads the current user role before allowing the admin request.
3. In `src/resources.controller.ts`, show `PropertyController.create`. Nest validates the body as `PropertyDto` from `src/dto.ts`, and the controller passes it to the service.
4. In `src/resources.service.ts`, show `PropertyService.create`. TypeORM's injected repository converts the DTO into a Property entity and saves it.
5. In `src/entities.ts`, show the Property table mapping and the two foreign keys. MySQL stores the row and generates the property ID. The repository returns the saved object to the service and controller. Nest serializes it as the 201 response in Postman.

## 5:30–6:00 · Demonstrate a protected route

Send **Protected route without token** from folder 06 and show 401. Optionally send the seeker denial request to show 403 after authenticating with the wrong role.

## 6:00–7:00 · Show MySQL results

Open the MySQL client and run `USE property_listing;`. Replace the example ID below with the demo property ID from Postman.

```sql
SELECT COUNT(*) AS matching_rows FROM properties WHERE propertyId = 1;
SELECT p.propertyId, p.propertyName, i.inquiryId, i.inquiryStatus
FROM properties p JOIN inquiries i ON i.propertyId = p.propertyId
ORDER BY i.inquiryId DESC LIMIT 5;
```

The first result should be 0 after the DELETE. The second query can show the separate inquiry and listing created by the full collection run.

## Submission

Upload the 5–10 minute recording to a service that provides a shareable link. Verify it in a private browser window. Put the working video link and the personal GitHub repository link on the PDF cover and submit them with the required files. The slides support the separate 10–15 minute Week 17 live presentation.

