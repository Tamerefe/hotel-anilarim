import { useState } from 'react';
import type { Language, Messages } from './i18n';
import { ICONS } from './icons';
import { badgeUrl, type Profile, type Room } from './profile';

const PAGE = 60;

// The cards load the same pictures for a canvas, which needs them requested this way.
const cors = { crossOrigin: 'anonymous', referrerPolicy: 'no-referrer', loading: 'lazy' } as const;

function RoomPicture({ room }: { room: Room }) {
  const [failed, setFailed] = useState(!room.thumbnail);
  return failed
    ? <img className="stand-in" src={ICONS.bed} alt="" />
    : <img src={room.thumbnail} alt="" {...cors} onError={() => setFailed(true)} />;
}

export function Rooms({ profile, messages, language }: { profile: Profile; messages: Messages; language: Language }) {
  if (!profile.counts) return <p>{messages.privateRooms}</p>;
  if (profile.rooms.length === 0) return <p>{messages.noRooms}</p>;
  const number = new Intl.NumberFormat(language);
  return (
    <ul className="rooms">
      {profile.rooms.map((room, index) => (
        <li key={`${index}-${room.name}`}>
          <RoomPicture room={room} />
          <div>
            <strong>{room.name}</strong>
            <span>{messages.roomLine(room.year, number.format(room.likes), number.format(room.capacity))}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Badges({ profile, messages }: { profile: Profile; messages: Messages }) {
  const [shown, setShown] = useState(PAGE);
  if (!profile.counts) return <p>{messages.privateBadges}</p>;
  if (profile.allBadges.length === 0) return <p>{messages.noBadges}</p>;
  return (
    <>
      <ul className="badges">
        {profile.allBadges.slice(0, shown).map((badge, index) => (
          <li key={`${index}-${badge.code}`}>
            <span className="slot"><img src={badgeUrl(badge.code)} alt="" {...cors} /></span>
            <div>
              <strong>{badge.name || badge.code}</strong>
              {badge.description && <span>{badge.description}</span>}
            </div>
          </li>
        ))}
      </ul>
      {shown < profile.allBadges.length && (
        <button type="button" className="plain" onClick={() => setShown(shown + PAGE)}>{messages.more}</button>
      )}
    </>
  );
}
