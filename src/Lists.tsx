import { useState } from 'react';
import type { Language, Messages } from './i18n';
import { ICONS } from './icons';
import { badgeUrl, headUrl, privacySettingsUrl, type Profile, type Room } from './profile';

const PAGE = 60;

// The cards load the same pictures for a canvas, which needs them requested this way.
const cors = { crossOrigin: 'anonymous', referrerPolicy: 'no-referrer', loading: 'lazy' } as const;

function RoomPicture({ room }: { room: Room }) {
  const [failed, setFailed] = useState(!room.thumbnail);
  return failed
    ? <img className="stand-in" src={ICONS.bed} alt="" />
    : <img src={room.thumbnail} alt="" {...cors} onError={() => setFailed(true)} />;
}

/** Explains how the owner of a private profile can make it visible. */
export function PrivacyHelp({ profile, messages }: { profile: Profile; messages: Messages }) {
  const { title, steps, link, note } = messages.privacyHelp;
  return (
    <section className="privacy-help">
      <h2><img src={ICONS.lock} alt="" />{title}</h2>
      <ol>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
      <a className="gold" href={privacySettingsUrl(profile.hotel)} target="_blank" rel="noreferrer">{link} ↗</a>
      <p>{note}</p>
    </section>
  );
}

export function Rooms({ profile, messages, language }: { profile: Profile; messages: Messages; language: Language }) {
  if (!profile.counts) return <><p>{messages.privateRooms}</p><PrivacyHelp profile={profile} messages={messages} /></>;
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
  if (!profile.counts) return <><p>{messages.privateBadges}</p><PrivacyHelp profile={profile} messages={messages} /></>;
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

/** Without `onOpen` the friends are plain text, as in the made-up sample profile. */
export function Friends({ profile, messages, onOpen }: { profile: Profile; messages: Messages; onOpen?: (name: string) => void }) {
  const [shown, setShown] = useState(PAGE);
  if (!profile.counts) return <><p>{messages.privateFriends}</p><PrivacyHelp profile={profile} messages={messages} /></>;
  if (profile.friends.length === 0) return <p>{messages.noFriends}</p>;
  return (
    <>
      <ul className="badges friends">
        {profile.friends.slice(0, shown).map((friend, index) => {
          const content = (
            <>
              <span className="slot">
                {friend.figure && <img src={headUrl(profile.hotel, friend.figure)} alt="" loading="lazy" referrerPolicy="no-referrer" />}
              </span>
              <span className="friend-text">
                <strong>{friend.name}</strong>
                {friend.motto && <span>{friend.motto}</span>}
              </span>
            </>
          );
          return (
            <li key={`${index}-${friend.name}`}>
              {onOpen
                ? <button type="button" title={messages.openFriend(friend.name)} onClick={() => onOpen(friend.name)}>{content}</button>
                : content}
            </li>
          );
        })}
      </ul>
      {shown < profile.friends.length && (
        <button type="button" className="plain" onClick={() => setShown(shown + PAGE)}>{messages.more}</button>
      )}
    </>
  );
}
