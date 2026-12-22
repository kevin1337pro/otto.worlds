import { Group } from 'three';
import { buildCoffeeRoom } from './coffee-scene';
import { buildElectronicsRoom } from './electronics-scene';
import { buildDealership } from './dealership-scene';
import { buildAtelierDoor } from './atelier-door';
import type { Materials } from './materials';
import type { RoomScene } from './scene';

export function buildConnectedAtelier(m: Materials, moka: Group, avant: Group, lift: Group | null): RoomScene {
  const coffee = buildCoffeeRoom(m, moka);
  const electronics = buildElectronicsRoom(m);
  const dealership = buildDealership(avant, lift);
  const door = buildAtelierDoor(), dealerDoor = buildAtelierDoor(true);
  const rooms = [coffee, electronics, dealership];
  const group = new Group();
  group.add(...rooms.map(room => room.group), door.group, dealerDoor.group);
  group.updateMatrixWorld(true);
  return {group, anchors: rooms.flatMap(room => room.anchors), collisions: rooms.flatMap(room => room.collisions),
    atelier: {coffee: coffee.group, electronics: electronics.group, dealership: dealership.group, door, dealerDoor}};
}
