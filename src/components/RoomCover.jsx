import { Status } from './Workspace'
import { useState } from 'react'

function examplePhoto(room) {
  if (room.equipment?.computers) return '/rooms/computer-lab.jpg'
  if (room.capacity >= 80) return '/rooms/lecture-hall.jpg'
  if (room.equipment?.smartBoard) return '/rooms/smart-classroom.jpg'
  if (room.equipment?.projector) return '/rooms/projector-room.jpg'
  if (room.capacity <= 15) return '/rooms/discussion-room.jpg'
  return '/rooms/seminar-room.jpg'
}

export default function RoomCover({ room, detail = false }) {
  const [failedImage, setFailedImage] = useState(null)
  const photo = room.image?.trim()
  const example = !photo || photo === failedImage

  return (
    <div className={detail ? 'room-banner' : 'room-cover'} data-room-photo={room._id}>
      <img
        src={example ? examplePhoto(room) : photo}
        alt={detail && !example ? room.name + ' classroom' : ''}
        loading={detail ? 'eager' : 'lazy'}
        onError={example ? undefined : () => setFailedImage(photo)}
      />
      {example && <span className="example-photo">Example photo</span>}
      {!detail && <Status value={room.status}/>}
    </div>
  )
}
