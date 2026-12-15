import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { User } from './user.entity';
import { ExchangeOffer } from './exchange-offer.entity';

@Entity('reviews')
@Unique(['offer', 'author'])
export class Review {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => ExchangeOffer) @JoinColumn({ name: 'offer_id' }) offer: ExchangeOffer;
  @ManyToOne(() => User) @JoinColumn({ name: 'author_id' }) author: User;
  @ManyToOne(() => User) @JoinColumn({ name: 'target_id' }) target: User;
  @Column({ type: 'smallint' }) rating: number;
  @Column({ type: 'text', nullable: true }) comment: string;
}