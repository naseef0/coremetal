import { loadSettings, tagManagerId } from "@/utils/settings";

/** The parts of every page. "site" is what the sections of a page need from Site settings. */
const CommonHandler = async () => ({
  ...(await loadSettings()),
  // The client asked for consent before anything loads
  Tracking: { tagManagerId: tagManagerId(), consent: true },
});
export default CommonHandler;
