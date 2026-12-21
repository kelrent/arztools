export type VerificationLevels = {
  0: string;
  1: string;
  2: string;
  3: string;
  4: string;
};
export type ExplicitContentLevels = {
  0: string;
  1: string;
  2: string;
};
export interface RolesChange {
  icon: string;
  unicodeEmoji: string;
  name: string;
  color: string;
  hoist: boolean;
  mentionable: boolean;
}

export type PermissionFlagsBitsLogs = {
  [key: string]: boolean;
};
export type KeysTransfrom =
  | 'nsfw'
  | 'topic'
  | 'rate_limit_per_user'
  | 'name'
  | 'type'
  | 'bitrate'
  | 'rtc_region'
  | 'video_quality_mode'
  | 'user_limit'
  | 'nameOfKey'
  | 'tags'
  | 'description'
  | 'color'
  | 'mentionable'
  | 'hoist';

export type GuildConfigUpdate =
  | 'system_channel_id'
  | 'afk_timeout'
  | 'default_message_notifications'
  | 'afk_channel_id'
  | 'name'
  | 'region'
  | 'icon'
  | 'verification_level'
  | 'mfa_level'
  | 'explicit_content_filter'
  | 'widget_disabled'
  | 'rules_channel_id'
  | 'public_updates_channel_id'
  | 'preferred_locale'
  | 'description';

export type Locations = {
  [key: string]: string;
  'brazil': string;
  'europe': string;
  'hongkong': string;
  'india': string;
  'japan': string;
  'russia': string;
  'singapore': string;
  'southafrica': string;
  'sydney': string;
  'us-central': string;
  'us-east': string;
  'us-south': string;
  'us-west': string;
};
