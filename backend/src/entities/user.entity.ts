import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) email: string;
  @Column({ name: 'password_hash' }) passwordHash: string;
  @Column() name: string;
  @Column({ default: 'user' }) role: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamp' }) createdAt: Date;
}