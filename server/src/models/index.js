import { User } from './User.js'
import { RoomType } from './RoomType.js'
import { Room } from './Room.js'
import { PriceRule } from './PriceRule.js'
import { RoomNight } from './RoomNight.js'
import { Block } from './Block.js'
import { Booking } from './Booking.js'
import { CalendarFeed } from './CalendarFeed.js'
import { Settings } from './Settings.js'
import { WebhookEvent } from './WebhookEvent.js'
import { Notification } from './Notification.js'
import { AuditLog } from './AuditLog.js'
import { GalleryCategory } from './GalleryCategory.js'
import { GalleryPhoto } from './GalleryPhoto.js'

export {
  User,
  RoomType,
  Room,
  PriceRule,
  RoomNight,
  Block,
  Booking,
  CalendarFeed,
  Settings,
  WebhookEvent,
  Notification,
  AuditLog,
  GalleryCategory,
  GalleryPhoto,
}

export const allModels = [
  User,
  RoomType,
  Room,
  PriceRule,
  RoomNight,
  Block,
  Booking,
  CalendarFeed,
  Settings,
  WebhookEvent,
  Notification,
  AuditLog,
  GalleryCategory,
  GalleryPhoto,
]

// Creates every collection index. Call once after connecting (the tests do).
export const initModels = () => Promise.all(allModels.map((m) => m.init()))
