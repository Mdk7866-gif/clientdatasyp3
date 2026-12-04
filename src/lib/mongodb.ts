import "server-only";
import { MongoClient, type Db } from "mongodb";
import { env } from "./env";

const globalMongo = globalThis as typeof globalThis & {
  mongoClient?: MongoClient;
};

export async function getDb(): Promise<Db> {
  if (!globalMongo.mongoClient) {
    globalMongo.mongoClient = new MongoClient(env.mongodbUri(), {
      serverSelectionTimeoutMS: 10000,
    });
  }
  await globalMongo.mongoClient.connect();
  return globalMongo.mongoClient.db("clientdatasyp3");
}
