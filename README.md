# Overview

My primary goal for this project was to step outside the "local host" bubble and dig into cloud infrastructure. As I move toward professional software engineering, I wanted to move beyond just making an app "work" and instead focus on how it scales, stays secure, and handles data in a distributed environment. This project served as a deep dive into AWS serverless architecture, pushing me to manage state and persistence without the safety net of a traditional local server.

Cantina Moderno is a full-stack restaurant management platform designed to handle the real-time demands of a busy restaurant. The core of the application is built on the AWS platform using Lambda, ApiGateway, DynamoDB, IAM, and S3. When a customer places an order, the frontend triggers a POST request via Amazon API Gateway. This invokes a Lambda function that validates the incoming data then placing the order into the database.

### How it Works
The users journey is straightforward but backed by complex logic:

For Customers: Users browse the digital menu, order, and proceed to a checkout. Once they submit their info, the system generates a unique order ID, calculates totals, and logs the transaction instantly.

For Staff: An administrative interface allows employees to query the database by phone number. They can manage the order lifecycle in real-time. They can move an order from from "Preparing" to "Ready for Pickup" or remove records once the order if needed.

I wrote this software specifically to understand the Request-Response cycle within a serverless ecosystem. I wanted to move past theoretical knowledge and actually weigh the trade-offs of using NoSQL for transactional data. By implementing RESTful principles with API Gateway and Lambda, I was able to build a high-performance system that remains incredibly cost-efficient, only "waking up" when a customer orders.

[Software Demo Video](https://youtu.be/FD2sV1AOaKU)

# Cloud Database

I am using Amazon DynamoDB, a fully managed NoSQL database service. I chose DynamoDB for this project because of its integration with the AWS ApiGateway and AWS Lambda and its ability to handle irregular traffic patterns, which is ideal for a high-volume restaurant environment.

The database structure is designed around a single table called "orders-core"
The table uses a partition key of the customer's phone number and the createAt as the sort key. I also created a GSI with orderNum as the Partition key

Each record in the table represents a unique customer order, defined by the following attributes:

- orderNum (String): A unique identifier for each transaction. This serves as the primary lookup key for the entire system.

- phoneNumber (Partition key): The primary contact method for the customer. This is used in the admin interface to query and filter specific orders.

- items (List/Map): A collection of objects representing the food items ordered, foodID,and individual item prices.

- status (String): Tracks the lifecycle of the order, typically transitioning from PENDING to READY or COMPLETED.

- totalCost (String): The final calculated price of the order, including taxes, stored as a numeric value for easy reporting.

- createdAt (Sort Key): An ISO 8601 timestamp generated at the moment the order hits the database.

- updatedAt (String): A dynamic timestamp that refreshes whenever the order status is modified by the restaurant staff.

# Development Environment
The development of this application was managed through a combination of local and cloud-based tools:

- VS Code: My primary Integrated Development Environment (IDE) for writing the application logic and managing the project structure.

- AWS Management Console: Used for configuring the API Gateway triggers, IAM roles, and monitoring DynamoDB tables.

- Git/GitHub: Utilized for version control and maintaining a clean history of architectural changes.

- Google stitch for website design and html code generation

# Useful Websites

{Make a list of websites that you found helpful in this project}

- [AWS SDK for JavaScript Documentation](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/welcome.html)
- [awsacademy](https://aws.amazon.com/training/awsacademy/)

# Future Work

{Make a list of things that you need to fix, improve, and add in the future.}

- Real-time Updates: Integrate a kitchen page or AWS SNS to allow the kitchen staff to see new orders appear instantly without manual refreshes.

- Authentication: Implement Amazon Cognito to secure the "Admin Login" section, ensuring only authorized personnel can update or delete orders.

- Menu Table: Implement a menu table that holds the menu and prices. Allowing Admins to update menu for dynamic menu updates on the website

# AI Disclosure. 
AI including Claud, gemini, and google stitch were used as teachers, guides, and tools. These tools were instrumental in helping me navigate the complexities of the AWS ecosystem, providing the "why" behind serverless design patterns and guiding the integration between API Gateway, AWS Lambda, and DynamoDB.

This project is broken down as follows:

- Backend Logic & Infrastructure: All backend architectural decisions, database schema design, and the core functional logic within the AWS Lambda functions were authored by me. AI was used here primarily as a resource to troubleshoot asynchronous execution and security permissions.

- Frontend Development: To maintain a high standard for the user interface, I utilized AI heavily for the generation and refinement of the HTML, CSS, and the client-side JavaScript responsible for the webpage’s interactivity. While I directed the styling and functional requirements, these frontend components should be viewed as a collaborative output between myself and generative AI models.

This collaborative approach allowed me to focus my engineering efforts on the structural integrity of the cloud backend while utilizing AI to achieve a polished frontend experience.