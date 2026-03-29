import { placeOrder, getOrdersByPhone, updateOrderStatus} from './dynamoService.mjs';

const commonHeaders = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
    'Access-Control-Allow-Origin': '*', 
    'Access-Control-Allow-Methods': 'OPTIONS,POST,GET,PUT,PATCH'
};

export const handler = async (event) => {
  const { httpMethod, path, pathParameters } = event;
  
  console.log(`Processing ${httpMethod} request for ${path}`);

  try {
      if (httpMethod === "OPTIONS") {
          return { statusCode: 200, headers: commonHeaders, body: "" };
      }

      // Example: GET /admin/orders/{phoneNumber}
      // GETS the orders from the database based on the phone number provided in the path
      if (httpMethod === "GET" && path.includes("/admin/orders")) {
          
          let phone = pathParameters?.phoneNumber;

          if (!phone) {
              const segments = path.split('/');
              phone = segments[segments.length - 1];
          }

          if (!phone || phone === "orders") {
              return {
                  statusCode: 400,
                  headers: commonHeaders,
                  body: JSON.stringify({ error: "Phone number is required in the path" })
              };
          }

          const result = await getOrdersByPhone(phone);
          return {
              statusCode: 200,
              headers: commonHeaders,
              body: JSON.stringify(result),
          };
      }

    // Example: PATCH /admin/orders/{phoneNumber}/status
    // Updates the status of the order
    if (httpMethod === "PATCH" && path.includes("/status")) {
      const segments = path.split('/');
      const phone = segments[segments.length - 2]; 
      
      const requestBody = JSON.parse(event.body);
      const newStatus = requestBody.status;
      const createdAt = requestBody.createdAt;
  
      const result = await updateOrderStatus(phone, createdAt, newStatus);
  
      return {
          statusCode: 200,
          headers: commonHeaders,
          body: JSON.stringify(result)
      };
  }

      // Example: POST /order
      // POSTS the order to the database
      if (httpMethod === "POST" && path === "/order") {
          const result = await placeOrder(JSON.parse(event.body));
          return { statusCode: 201, headers: commonHeaders, body: JSON.stringify(result) };
      }

      return {
          statusCode: 404,
          headers: commonHeaders,
          body: JSON.stringify({ error: `Route ${path} not found` }),
      };

  } catch (error) {
      console.error("Handler Error:", error);
      return {
          statusCode: 500,
          headers: commonHeaders,
          body: JSON.stringify({ error: error.message }),
      };
  }
};