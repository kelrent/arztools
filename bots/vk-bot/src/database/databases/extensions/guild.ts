import { Prisma } from '@generated/prisma';
import logger from '~/logger';
import prisma from '../main';

export default Prisma.defineExtension((client) => {
  return client.$extends({
    name: 'guild-ext',
    model: {
      guild: {
        /**
         * Initialize guilds in the database.
         * @param guilds - Array of guilds to initialize. (id, name)
         */
        async initGuilds(guilds: { id: string; name: string }[]) {
          const retryTransaction = async (operations: () => Promise<void>, retries: number = 3, delay: number = 1000) => {
            for (let attempt = 0; attempt <= retries; attempt++) {
              try {
                await client.$transaction(operations);
                return;
              } catch (error: any) {
                const isRetrievableError =
                  error?.message?.includes('write conflict') || error?.message?.includes('deadlock') || error?.message?.includes('Transaction API error: Unable to start a transaction');

                if (attempt < retries && isRetrievableError) {
                  logger.warn(`Transaction failed: ${error.message}. Retrying... (${retries - attempt} retries left)`);
                  await new Promise((resolve) => setTimeout(resolve, delay));
                  delay *= 2;
                } else {
                  throw error;
                }
              }
            }
          };

          try {
            await retryTransaction(async () => {
              await client.$transaction(
                guilds.map(({ id, name }) =>
                  prisma.guild.upsert({
                    where: { id },
                    update: { name },
                    create: {
                      id,
                      name,
                      loggerConfig: { create: {} }
                    }
                  })
                )
              );
            });
          } catch (error) {
            logger.error('Error during initialization:', error);
          }
        }
      }
    }
  });
});
