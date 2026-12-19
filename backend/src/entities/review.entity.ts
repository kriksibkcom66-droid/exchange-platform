
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  CreateDateColumn,
} from 'typeorm';

import { User } from './user.entity';
import { ExchangeOffer } from './exchange-offer.entity';

@Entity('reviews')
@Unique(['offer', 'author'])
export class Review {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ExchangeOffer, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'offer_id' })
  offer: ExchangeOffer;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'author_id' })
  author: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'target_id' })
  target: User;

  @Column({ type: 'smallint' })
  rating: number;

  @Column({ type: 'text', nullable: true })
  comment: string | null;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamp',
  })
  createdAt: Date;
}
