/** Shows nothing until the player's own avatar has loaded. */
export function Visitor({ avatar }: { avatar: HTMLImageElement | null }) {
  return avatar && <img className="visitor" src={avatar.src} crossOrigin="anonymous" referrerPolicy="no-referrer" alt="" />;
}
