import { definePlugin, toaster } from "@decky/api";
import {
  ButtonItem,
  DropdownItem,
  PanelSection,
  PanelSectionRow,
  SliderField,
  staticClasses,
  type SingleDropdownOption,
} from "@decky/ui";
import { useMemo, useState } from "react";
import { FaDice } from "react-icons/fa";
import {
  DEFAULT_FILTERS,
  isDefaultFilters,
  loadFilters,
  MAX_PLAYTIME_HOURS,
  MIN_PLAYTIME_HOURS,
  saveFilters,
  type FamilyFilter,
  type GameFilters,
  type InstalledFilter,
  type PlaytimeFilter,
  type SourceFilter,
} from "./filters";
import {
  filterLibraryGames,
  getLibraryCollections,
  getLibraryGames,
  openGamePage,
  pickRandomGame,
} from "./library";

const INSTALLED_OPTIONS: SingleDropdownOption[] = [
  { data: "all", label: "All" },
  { data: "installed", label: "Installed only" },
  { data: "not_installed", label: "Not installed only" },
];

const SOURCE_OPTIONS: SingleDropdownOption[] = [
  { data: "all", label: "All" },
  { data: "steam", label: "Only Steam games" },
  { data: "other", label: "Only other" },
];

const FAMILY_OPTIONS: SingleDropdownOption[] = [
  { data: "all", label: "All" },
  { data: "own", label: "Only own" },
  { data: "family", label: "Only other family members" },
];

const PLAYTIME_OPTIONS: SingleDropdownOption[] = [
  { data: "all", label: "All" },
  { data: "never_played", label: "Never played" },
  { data: "more_than", label: "Played more than" },
  { data: "less_than", label: "Played less than" },
  { data: "prefer_less", label: "Prefer less playtime" },
  { data: "prefer_more", label: "Prefer more playtime" },
];

function Content() {
  const [filters, setFilters] = useState<GameFilters>(loadFilters);

  const allGames = useMemo(() => getLibraryGames(), []);
  const collections = useMemo(() => getLibraryCollections(), []);

  const collectionOptions = useMemo<SingleDropdownOption[]>(
    () => [
      { data: "", label: "All" },
      ...collections.map((collection) => ({
        data: collection.id,
        label: collection.name,
      })),
    ],
    [collections]
  );

  const selectedCollectionId = useMemo(() => {
    if (
      filters.collectionId !== "" &&
      collections.some((collection) => collection.id === filters.collectionId)
    ) {
      return filters.collectionId;
    }
    return "";
  }, [collections, filters.collectionId]);

  const filteredGames = useMemo(
    () => filterLibraryGames(allGames, filters, collections),
    [allGames, filters, collections]
  );

  const updateFilters = (patch: Partial<GameFilters>) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      saveFilters(next);
      return next;
    });
  };

  const resetFilters = () => {
    const next = { ...DEFAULT_FILTERS };
    saveFilters(next);
    setFilters(next);
  };

  const onPickRandom = () => {
    const currentGames = getLibraryGames();
    const currentCollections = getLibraryCollections();
    const matchingGames = filterLibraryGames(
      currentGames,
      filters,
      currentCollections
    );
    const picked = pickRandomGame(matchingGames, filters.playtime);
    if (!picked) {
      toaster.toast({
        title: "Random Game",
        body:
          currentGames.length === 0
            ? "No games found in library."
            : "No games match the current filters.",
      });
      return;
    }

    openGamePage(picked.appid);
  };

  return (
    <>
      <PanelSection>
        <PanelSectionRow>
          <ButtonItem
            layout="below"
            disabled={filteredGames.length === 0}
            onClick={onPickRandom}
          >
            Open Random Game ({filteredGames.length})
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title="Filters">
        <PanelSectionRow>
          <DropdownItem
            label="Installed"
            layout="below"
            rgOptions={INSTALLED_OPTIONS}
            selectedOption={filters.installed}
            onChange={(option) =>
              updateFilters({ installed: option.data as InstalledFilter })
            }
          />
        </PanelSectionRow>

        <PanelSectionRow>
          <DropdownItem
            label="Steam"
            layout="below"
            rgOptions={SOURCE_OPTIONS}
            selectedOption={filters.source}
            onChange={(option) =>
              updateFilters({ source: option.data as SourceFilter })
            }
          />
        </PanelSectionRow>

        <PanelSectionRow>
          <DropdownItem
            label="Steam Family"
            layout="below"
            rgOptions={FAMILY_OPTIONS}
            selectedOption={filters.family}
            onChange={(option) =>
              updateFilters({ family: option.data as FamilyFilter })
            }
          />
        </PanelSectionRow>

        <PanelSectionRow>
          <DropdownItem
            label="Collection"
            layout="below"
            rgOptions={collectionOptions}
            selectedOption={selectedCollectionId}
            onChange={(option) =>
              updateFilters({ collectionId: option.data as string })
            }
          />
        </PanelSectionRow>

        <PanelSectionRow>
          <DropdownItem
            label="Playtime"
            layout="below"
            rgOptions={PLAYTIME_OPTIONS}
            selectedOption={filters.playtime}
            onChange={(option) =>
              updateFilters({ playtime: option.data as PlaytimeFilter })
            }
          />
        </PanelSectionRow>

        {filters.playtime === "more_than" && (
          <PanelSectionRow>
            <SliderField
              label="Minimum playtime"
              value={filters.minPlaytimeHours}
              min={MIN_PLAYTIME_HOURS}
              max={MAX_PLAYTIME_HOURS}
              step={1}
              showValue={true}
              valueSuffix=" h"
              resetValue={DEFAULT_FILTERS.minPlaytimeHours}
              onChange={(value) => updateFilters({ minPlaytimeHours: value })}
            />
          </PanelSectionRow>
        )}

        {filters.playtime === "less_than" && (
          <PanelSectionRow>
            <SliderField
              label="Maximum playtime"
              value={filters.maxPlaytimeHours}
              min={MIN_PLAYTIME_HOURS}
              max={MAX_PLAYTIME_HOURS}
              step={1}
              showValue={true}
              valueSuffix=" h"
              resetValue={DEFAULT_FILTERS.maxPlaytimeHours}
              onChange={(value) => updateFilters({ maxPlaytimeHours: value })}
            />
          </PanelSectionRow>
        )}

        <PanelSectionRow>
          <ButtonItem
            layout="below"
            disabled={isDefaultFilters(filters)}
            onClick={resetFilters}
          >
            Reset Filters
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </>
  );
}

export default definePlugin(() => ({
  name: "Random Game",
  titleView: <div className={staticClasses.Title}>Random Game</div>,
  content: <Content />,
  icon: <FaDice />,
}));
