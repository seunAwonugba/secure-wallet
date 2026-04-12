import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migrations1775996642936 implements MigrationInterface {
  name = 'Migrations1775996642936';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE \`transactions\` (\`id\` varchar(36) NOT NULL, \`reference\` varchar(36) NOT NULL, \`walletId\` varchar(255) NOT NULL, \`type\` enum ('credit', 'debit') NOT NULL, \`amount\` decimal(18,2) NOT NULL DEFAULT '0.00', \`status\` enum ('pending', 'success', 'failed') NOT NULL DEFAULT 'pending', \`idempotencyKey\` varchar(255) NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`UQ_TRX\` (\`reference\`), UNIQUE INDEX \`UQ_IDEM_TRX\` (\`idempotencyKey\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`,
    );
    await queryRunner.query(
      `ALTER TABLE \`transactions\` ADD CONSTRAINT \`FK_a88f466d39796d3081cf96e1b66\` FOREIGN KEY (\`walletId\`) REFERENCES \`wallets\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`transactions\` DROP FOREIGN KEY \`FK_a88f466d39796d3081cf96e1b66\``,
    );
    await queryRunner.query(`DROP INDEX \`UQ_IDEM_TRX\` ON \`transactions\``);
    await queryRunner.query(`DROP INDEX \`UQ_TRX\` ON \`transactions\``);
    await queryRunner.query(`DROP TABLE \`transactions\``);
  }
}
