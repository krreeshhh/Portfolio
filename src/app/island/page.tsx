import type { Metadata } from "next";
import "./island.css";
import { IslandGame } from "@/components/island/IslandGame";

export const metadata: Metadata = {
  title: "Island | Krish",
  description:
    "Playable pixel-art archipelago built from Krishna Prasath's (krreeshhh) GitHub contribution graph.",
};

export default function IslandPage() {
  return <IslandGame />;
}
