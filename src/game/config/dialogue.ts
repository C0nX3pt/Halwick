export type SpeakerId = 'oldMan' | 'merchant' | 'hero';

export interface SpeakerDef {
  /** Display name; the hero's comes from the adventure's character. */
  name: string;
  /** Portrait styling for the dialogue box. */
  portrait: { skin: string; hair: string; robe: string; beard?: string; hat?: string };
}

export const SPEAKERS: Record<SpeakerId, SpeakerDef> = {
  oldMan: { name: 'Old Man', portrait: { skin: '#e2b896', hair: '#e8e4dc', robe: '#6d5a3c', beard: '#f1ede6' } },
  merchant: { name: 'Merchant', portrait: { skin: '#d6a27c', hair: '#4a3222', robe: '#2f5d8a', hat: '#7a2f24' } },
  hero: { name: 'You', portrait: { skin: '#e8bd96', hair: '#6b4528', robe: '#3e6b3a' } },
};

export interface DialogueLine {
  speaker: SpeakerId;
  text: string;
}

export type ConversationId =
  | 'opening'
  | 'plotFound'
  | 'cottageBuilt'
  | 'merchant'
  | 'marketFound'
  | 'tutorialEnd'
  | 'bannerThought'
  | 'banner'
  | 'oldManChat';

export interface ConversationDef {
  id: ConversationId;
  /** Repeatable chats are never recorded as finished. */
  repeatable?: boolean;
  lines: DialogueLine[];
  /** Short hint shown once the conversation ends; never reveals a hidden location outright. */
  hint?: string;
}

const om = (text: string): DialogueLine => ({ speaker: 'oldMan', text });
const me = (text: string): DialogueLine => ({ speaker: 'hero', text });
const mc = (text: string): DialogueLine => ({ speaker: 'merchant', text });

export const CONVERSATIONS: Record<ConversationId, ConversationDef> = {
  opening: {
    id: 'opening',
    hint: 'The Old Man spoke of a clearing just beyond his cottage.',
    lines: [
      om("Well now... a traveler! It's been quite some time since I've had any company. What brings you out to these forgotten lands?"),
      me("I've been traveling for months. I'm hoping to find somewhere peaceful. Somewhere I can call home."),
      om("Peaceful, eh? Well, there's certainly no shortage of peace around here! Though I'm afraid there's not much else these days."),
      me("I don't mind a little hard work."),
      om('Is that an axe I see on your back? There used to be a lovely little clearing just beyond my cottage. A bit overgrown these days, but nothing a strong pair of hands couldn\'t fix.'),
      om("I've got an old pickaxe you can borrow, too. Haven't had much use for it in years. Should still be good enough to clear away these ol' stones."),
      om("Clear yourself a little space, and we'll see about getting you a proper roof over your head."),
    ],
  },
  plotFound: {
    id: 'plotFound',
    hint: "You can store supplies at the Old Man's cottage for now.",
    lines: [
      om("Well, would you look at that! I knew there was a good bit of land beneath all that mess. You'll need some wood and stone to build yourself a cottage. You're welcome to leave your supplies at my place until you've somewhere of your own to store them."),
    ],
  },
  cottageBuilt: {
    id: 'cottageBuilt',
    hint: 'An old storage depot may lie somewhere close by.',
    lines: [
      om("Well, would you look at that! It's been a long time since I've seen a new home built around here. It'll be nice having a neighbor again."),
      me("Thank you for helping me get settled. I think I'm going to like it here."),
      om("You know, if you're planning on clearing more of this land, you're going to need somewhere to keep all those supplies."),
      om('I seem to remember there being a storage depot around here once upon a time. Not too far from where we\'re standing, actually.'),
      om('Might still be something left of it beneath all those trees and stones. Worth having a look, I\'d say!'),
    ],
  },
  merchant: {
    id: 'merchant',
    hint: 'The merchant thinks a market stand could fit somewhere nearby.',
    lines: [
      mc("Well, this is a surprise! I've traveled these roads for years, and I never expected to see anyone rebuilding out here."),
      me("I'm making a home for myself. There's still quite a bit of work to be done, though."),
      mc("So I see! You've certainly gathered a fair amount of supplies. I might be interested in taking some of those off your hands."),
      mc("Tell you what. Why don't we clear a little space over there? We could set up a market stand and make trading a little easier for the both of us."),
    ],
  },
  marketFound: {
    id: 'marketFound',
    lines: [
      mc('Ha! Would you look at that? Seems someone had the same idea long before we came along. A little wood and stone should get this place looking respectable again!'),
    ],
  },
  tutorialEnd: {
    id: 'tutorialEnd',
    lines: [
      om('My, my... a new cottage, a storage depot, and now a market stand. This place is already beginning to feel alive again.'),
      me('Do you remember what else used to be here?'),
      om("Oh, there was quite a bit more, I reckon. But it's been so many years, and my memory isn't quite what it used to be."),
      om('Keep clearing away those trees and stones. You never know what you might find beneath all that overgrowth.'),
      om("And don't be a stranger! You're always welcome to stop by for a chat."),
    ],
  },
  bannerThought: {
    id: 'bannerThought',
    lines: [
      me('I wonder what this is. It looks like it must have meant something to the people who once lived here. Maybe the old man will know.'),
    ],
  },
  banner: {
    id: 'banner',
    lines: [
      om('Where did you find this?'),
      me('Beneath some trees and stones nearby. Do you recognize it?'),
      om('Recognize it? I grew up beneath that very banner. That golden tree once stood for the people who called these lands home.'),
      om("I haven't seen one of these in more years than I care to count. I thought they had all been lost in the fires."),
      me('The fires?'),
      om("Aye... These lands weren't always as quiet as they are now. There was a terrible war when I was just a boy. My family escaped into the hills, but many others weren't so fortunate."),
      om("Perhaps I'll tell you more another time. For now, it does my heart good to see someone breathing life into this place again."),
    ],
  },
  oldManChat: {
    id: 'oldManChat',
    repeatable: true,
    lines: [om('Good to see you, neighbor. Keep at it, and mind those old stones!')],
  },
};

/** Every non-repeatable conversation, in story order; used when older adventures skip the introduction. */
export const STORY_ORDER: ConversationId[] = ['opening', 'plotFound', 'cottageBuilt', 'merchant', 'marketFound', 'tutorialEnd'];
