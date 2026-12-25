import { GearIconName } from "@/components/ui/GearGlyph";

export interface PhoneModelCollection {
  handle: string;
  title: string;
  icon: GearIconName;
  image?: string;
  href: string;
}

export const GEAR_CATE: PhoneModelCollection[] = [
  {
    handle: "mouse",
    title: "Chuột",
    icon: "mouse",
    href: "/chuot/logitech-gaming",
  },
  {
    handle: "keyboard",
    title: "Bàn phím",
    icon: "keyboard",
    href: "/ban-phim/logitech-gaming",
  },
  {
    handle: "headphones",
    title: "Tai nghe",
    icon: "headphones",
    href: "/headphones/logitech-gaming",
  },
  {
    handle: "webcam",
    title: "Webcam",
    icon: "webcam",
    href: "/webcam/logitech-business",
  },
  {
    handle: "speaker",
    title: "Loa",
    icon: "speaker",
    href: "/speaker/logitech",
  },
  {
    handle: "receiver",
    title: "Đầu Thu",
    icon: "receiver",
    href: "/dau-thu",
  },
];
