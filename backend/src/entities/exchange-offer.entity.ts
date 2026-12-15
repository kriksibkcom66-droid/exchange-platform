import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';
import { Item } from './item.entity';

@Entity('exchange_offers')
export class ExchangeOffer {
  @PrimaryGeneratedColumn() id: number;
  @ManyToOne(() => User) @JoinColumn({ name: 'initiator_id' }) initiator: User;
  @ManyToOne(() => User) @JoinColumn({ name: 'receiver_id' }) receiver: User;
  @ManyToOne(() => Item) @JoinColumn({ name: 'offered_item_id' }) offeredItem: Item;
  @ManyToOne(() => Item) @JoinColumn({ name: 'requested_item_id' }) requestedItem: Item;
  @Column({ default: 'pending' }) status: string;
  @Column({ name: 'initiator_confirmed', default: false }) initiatorConfirmed: boolean;
  @Column({ name: 'receiver_confirmed', default: false }) receiverConfirmed: boolean;
}