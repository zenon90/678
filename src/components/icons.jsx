const S = ({ children, size = '1em', ...rest }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...rest}
  >
    {children}
  </svg>
);

export const Menu = (p) => (
  <S {...p}>
    <path d="M4 7h16M4 12h16M4 17h11" />
  </S>
);
export const Close = (p) => (
  <S {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </S>
);
export const Home = (p) => (
  <S {...p}>
    <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />
  </S>
);
export const Megaphone = (p) => (
  <S {...p}>
    <path d="M3 11v2a1 1 0 0 0 1 1h2l4 4V6L6 10H4a1 1 0 0 0-1 1z" />
    <path d="M14 8.5a4 4 0 0 1 0 7M17 5.5a8 8 0 0 1 0 13" />
  </S>
);
export const Layers = (p) => (
  <S {...p}>
    <path d="M12 3 3 7.5l9 4.5 9-4.5z" />
    <path d="M3 12.5 12 17l9-4.5M3 17 12 21.5 21 17" />
  </S>
);
export const Users = (p) => (
  <S {...p}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
    <path d="M16 5.5a3 3 0 0 1 0 5.6M17.5 20a5.6 5.6 0 0 0-1.6-4" />
  </S>
);
export const Sparkles = (p) => (
  <S {...p}>
    <path d="M12 3l1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />
    <path d="M18.5 15.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" />
  </S>
);
export const Check = (p) => (
  <S {...p}>
    <path d="M20 7 9.5 17.5 4 12" />
  </S>
);
export const CheckCircle = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M8.5 12.2l2.4 2.4 4.6-4.9" />
  </S>
);
export const Chat = (p) => (
  <S {...p}>
    <path d="M20.5 12a8 8 0 0 1-11.7 7.1L4 20.5l1.4-4.6A8 8 0 1 1 20.5 12z" />
  </S>
);
export const Shield = (p) => (
  <S {...p}>
    <path d="M12 3l7 3v5.5c0 4.4-2.9 7.6-7 9.5-4.1-1.9-7-5.1-7-9.5V6z" />
    <path d="M9.5 12.2l1.9 1.9 3.6-3.8" />
  </S>
);
export const Key = (p) => (
  <S {...p}>
    <circle cx="8" cy="15" r="3.6" />
    <path d="M10.6 12.4 20 3M17 6l2 2M14.5 8.5l2 2" />
  </S>
);
export const Download = (p) => (
  <S {...p}>
    <path d="M12 4v10m0 0 4-4m-4 4-4-4" />
    <path d="M5 18.5h14" />
  </S>
);
export const Play = (p) => (
  <S {...p} fill="currentColor" stroke="none">
    <path d="M8 5.5v13l11-6.5z" />
  </S>
);
export const Pause = (p) => (
  <S {...p} fill="currentColor" stroke="none">
    <rect x="7" y="5" width="3.6" height="14" rx="1.2" />
    <rect x="13.4" y="5" width="3.6" height="14" rx="1.2" />
  </S>
);
export const User = (p) => (
  <S {...p}>
    <circle cx="12" cy="8.5" r="3.6" />
    <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
  </S>
);
export const Globe = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.4 3.6 8.5S14.4 18.1 12 20.5C9.6 18.1 8.4 15.1 8.4 12S9.6 5.9 12 3.5z" />
  </S>
);
export const Plus = (p) => (
  <S {...p}>
    <path d="M12 5v14M5 12h14" />
  </S>
);
export const Trash = (p) => (
  <S {...p}>
    <path d="M4.5 7h15M9 7V4.8h6V7M6.5 7l.8 12.2a1 1 0 0 0 1 .8h7.4a1 1 0 0 0 1-.8L17.5 7" />
  </S>
);
export const Send = (p) => (
  <S {...p}>
    <path d="M4.5 12 20 4.5 14 20l-2.6-6.2z" />
    <path d="M11.4 13.8 20 4.5" />
  </S>
);
export const Paperclip = (p) => (
  <S {...p}>
    <path d="M9.5 12.5 15 7a3 3 0 1 1 4.2 4.2l-7 7a5 5 0 0 1-7.1-7.1l6.4-6.4" />
  </S>
);
export const Link2 = (p) => (
  <S {...p}>
    <path d="M9.5 14.5 14.5 9.5" />
    <path d="M13 6.5 15 4.5a4 4 0 0 1 5.5 5.5l-2 2" />
    <path d="M11 17.5 9 19.5a4 4 0 0 1-5.5-5.5l2-2" />
  </S>
);
export const Image = (p) => (
  <S {...p}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M4.5 17l4.2-4.2 3.3 3.3 3-3 4.5 4.4" />
  </S>
);
export const Video = (p) => (
  <S {...p}>
    <rect x="3" y="6" width="12" height="12" rx="3" />
    <path d="M15 11l5-3v8l-5-3z" />
  </S>
);
export const Mic = (p) => (
  <S {...p}>
    <rect x="9.2" y="3" width="5.6" height="10" rx="2.8" />
    <path d="M6 11.5a6 6 0 0 0 12 0M12 17.5V21" />
  </S>
);
export const Volume = (p) => (
  <S {...p}>
    <path d="M4 10v4h3l4 3.5v-11L7 10z" />
    <path d="M15 9.5a3.5 3.5 0 0 1 0 5M17.5 7a7 7 0 0 1 0 10" />
  </S>
);
export const Logout = (p) => (
  <S {...p}>
    <path d="M14 5.5H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h7" />
    <path d="M17 8.5 20.5 12 17 15.5M11 12h9" />
  </S>
);
export const Login = (p) => (
  <S {...p}>
    <path d="M10 5.5h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7" />
    <path d="M7 8.5 3.5 12 7 15.5M3.5 12h9" />
  </S>
);
export const ArrowStart = (p) => (
  <S {...p}>
    <path d="M15 5l-7 7 7 7" />
  </S>
);
export const Copy = (p) => (
  <S {...p}>
    <rect x="9" y="9" width="11" height="11" rx="2.5" />
    <path d="M15 6.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h.5" />
  </S>
);
export const Whatsapp = (p) => (
  <S {...p}>
    <path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.5L3.5 20.5l1.4-4.3A8.5 8.5 0 1 1 20.5 11.7z" />
    <path d="M8.8 8.4c-.4 0-.8.2-1 .5-.3.4-.7 1.1-.4 2 .4 1.4 1.5 2.8 2.8 3.5 1 .6 1.8.8 2.4.6.5-.1 1-.6 1.1-1.1.1-.4 0-.7-.2-.9l-1.3-.7c-.2-.1-.5 0-.7.2l-.4.5c-.1.2-.4.2-.6.1-.7-.3-1.5-1-1.9-1.7-.1-.2 0-.4.1-.6l.4-.4c.2-.2.2-.5.1-.7l-.6-1.2c-.1-.2-.3-.2-.5-.2z" />
  </S>
);
export const Telegram = (p) => (
  <S {...p}>
    <path d="M21 4.5 2.8 11.2c-.6.2-.6 1 0 1.2l4.4 1.4 1.7 5c.2.5.8.6 1.1.2l2.4-2.6 4.3 3.2c.5.3 1.1 0 1.2-.5L22 5.4c.1-.6-.5-1.1-1-.9z" />
    <path d="M7.2 13.8 19 6.5l-8.4 8.3-.4 3.4" />
  </S>
);
export const Gmail = (p) => (
  <S {...p}>
    <rect x="2.5" y="5.5" width="19" height="13" rx="3" />
    <path d="M3.5 7.5 12 13.5l8.5-6" />
  </S>
);
export const Facebook = (p) => (
  <S {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <path d="M14.8 8.2h-1.5c-.9 0-1.4.5-1.4 1.4v1.3h2.6l-.4 2.4h-2.2V20" />
  </S>
);
export const Instagram = (p) => (
  <S {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="3.9" />
    <circle cx="17" cy="7" r="1" fill="currentColor" stroke="none" />
  </S>
);
export const Google = (p) => (
  <S {...p}>
    <path d="M20.5 12.2c0-.6-.1-1.2-.2-1.7H12v3.3h4.8a4.2 4.2 0 0 1-1.8 2.7v2.3h2.9c1.7-1.6 2.6-3.9 2.6-6.6z" />
    <path d="M12 21c2.4 0 4.4-.8 5.9-2.2l-2.9-2.3c-.8.6-1.8.9-3 .9a5.3 5.3 0 0 1-5-3.6H4v2.4A9 9 0 0 0 12 21z" />
    <path d="M7 13.8a5.4 5.4 0 0 1 0-3.6V7.8H4a9 9 0 0 0 0 8.4z" />
    <path d="M12 6.6c1.3 0 2.5.5 3.4 1.3l2.5-2.5A9 9 0 0 0 4 7.8l3 2.4a5.3 5.3 0 0 1 5-3.6z" />
  </S>
);
export const Apple = (p) => (
  <S {...p}>
    <path d="M15.6 12.3c0-1.9 1.5-2.8 1.6-2.9-.9-1.3-2.2-1.4-2.7-1.5-1.2-.1-2.3.7-2.9.7-.6 0-1.5-.7-2.5-.7-1.3 0-2.5.8-3.2 1.9-1.4 2.4-.4 5.9 1 7.8.6 1 1.4 2.1 2.4 2 1-.1 1.3-.6 2.5-.6s1.5.6 2.5.6 1.7-1 2.3-1.9c.7-1 1-2 1-2.1-.1 0-2-.8-2-3.3z" />
    <path d="M13.9 6.4c.5-.6.9-1.5.8-2.4-.8 0-1.7.5-2.2 1.2-.5.5-.9 1.4-.8 2.3.9.1 1.7-.4 2.2-1.1z" />
  </S>
);
export const Bell = (p) => (
  <S {...p}>
    <path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 4 1.5 5.5 1.5 5.5H5S6.5 14 6.5 10z" />
    <path d="M10 19a2 2 0 0 0 4 0" />
  </S>
);
export const Settings = (p) => (
  <S {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.1a2 2 0 1 1 4 0A1.7 1.7 0 0 0 16.9 5.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z" />
  </S>
);
