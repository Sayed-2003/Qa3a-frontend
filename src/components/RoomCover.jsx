import { Status } from './Workspace'
import PhotoGallery from './PhotoGallery'

function examplePhoto(room) {
  if (room.equipment?.computers) return '/rooms/computer-lab.jpg'
  if (room.capacity >= 80) return '/rooms/lecture-hall.jpg'
  if (room.equipment?.smartBoard) return '/rooms/smart-classroom.jpg'
  if (room.equipment?.projector) return '/rooms/projector-room.jpg'
  if (room.capacity <= 15) return '/rooms/discussion-room.jpg'
  return '/rooms/seminar-room.jpg'
}

export default function RoomCover({ room, detail = false, single = false }) {
  return (
    <PhotoGallery record={room} fallback={examplePhoto(room)} detail={detail} single={single}>
      {!detail && <Status value={room.status} />}
    </PhotoGallery>
  )
}
