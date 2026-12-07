import { definePlugin, toaster } from "@decky/api";
import {
  ButtonItem,
  PanelSection,
  PanelSectionRow,
  staticClasses,
} from "@decky/ui";
import { FaDice } from "react-icons/fa";
import { getLibraryGames, openGamePage, pickRandomGame } from "./library";

function Content() {
  const games = getLibraryGames();

  const onPickRandom = () => {
    const currentGames = getLibraryGames();
    const picked = pickRandomGame(currentGames);
    if (!picked) {
      toaster.toast({
        title: "Random Game",
        body: "No games found in library.",
      });
      return;
    }

    openGamePage(picked.appid);
  };

  return (
    <PanelSection>
      <PanelSectionRow>
        <ButtonItem
          layout="below"
          disabled={games.length === 0}
          onClick={onPickRandom}
        >
          Open Random Game ({games.length})
        </ButtonItem>
      </PanelSectionRow>
    </PanelSection>
  );
}

export default definePlugin(() => ({
  name: "Random Game",
  titleView: <div className={staticClasses.Title}>Random Game</div>,
  content: <Content />,
  icon: <FaDice />,
}));
