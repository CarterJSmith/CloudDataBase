import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  ScanCommand,
  PutCommand,
  GetCommand,
  DeleteCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});

const mydynamodb = DynamoDBDocumentClient.from(client);

const tableName = "orders-core";

export const placeOrder = async (requestBody) => {
  try {

    const customerPhone = requestBody.customerInfo.phone;
    // Generate unique order ID based on the last 4 digits of the phone number and random characters
    const orderID = generateOrderId(customerPhone);

    const items = calcOrderItems(requestBody.items);
    const totalCost = requestBody.totals.total;
    const createdAt = new Date().toISOString();


    // DynamoDB expects this data schema
    const params = {
      TableName: tableName,
      Item: {
        orderNum: orderID,
        status: "order-placed",
        phoneNumber: customerPhone,
        items: items,
        totalCost: totalCost,
        createdAt: createdAt,
      },
    };

    await mydynamodb.send(new PutCommand(params));

    // Return the generated order ID to the client for reference
    return {
      success: true,
      orderId: orderID
  };
}   catch (error) {
    console.error("Error adding DynamoDB service request:", error);
    throw error; 
  }
};

// Generates a unique order ID based on the last 4 digits of the phone number and random characters
const generateOrderId = (phoneNumber) => {
  const chars  = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const last4  = phoneNumber.replace(/\D/g, "").slice(-4);
  const random = Array.from({ length: 4 }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join("");
  return `${last4}-${random}`;
}

const calcOrderItems = (items = []) =>
  items.map(item => ({
    itemId: item.id,
    itemName: item.name,
    quantity: item.quantity,
    price: item.price,
    
  }));


  export async function getOrdersByPhone(phone) {
    const params = {
        TableName: tableName,
        KeyConditionExpression: "phoneNumber = :ph",
        ExpressionAttributeValues: { ":ph": phone },
        ScanIndexForward: false, // Newest orders first
    };

    try {
        const result = await mydynamodb.send(new QueryCommand(params));
        const orders = result.Items || [];

        return {
            orders: orders,
            count: result.Count || 0,
            source: "phone-query",
        };
    } catch (error) {
        console.error("Database Query Error:", error);
        throw error;
    }
}


export const updateOrderStatus = async (phone, createdAt, newStatus) => {
  const params = {
      TableName: "orders-core",
      Key: { 
          phoneNumber: phone,
          createdAt: createdAt
      },
      UpdateExpression: "SET #s = :s",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: { ":s": newStatus },
      ReturnValues: "ALL_NEW"
  };

  try {
    if (newStatus === "Delete")
    {
      deleteOrder(phone, createdAt);
      return { success: true, message: "Order deleted successfully" };
    }
    else{
      const result = await mydynamodb.send(new UpdateCommand(params));
      return { success: true, updatedOrder: result.Attributes };
    }
      
  } catch (error) {
      console.error("DynamoDB Update Error:", error);
      throw error;
  }
};

export const deleteOrder = async (phone, createdAt) => {
  const params = {
      TableName: "orders-core",
      Key: { 
          phoneNumber: phone,
          createdAt: createdAt
      }
  };

  try {
      await mydynamodb.send(new DeleteCommand(params));
      return { success: true, message: "Order permanently deleted" };
  } catch (error) {
      console.error("DynamoDB Delete Error:", error);
      throw error;
  }
};
