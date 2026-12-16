/**
 * AdManager — готов к подключению рекламного SDK (VK Games / RuStore / Web).
 * Не содержит фальшивой рекламы или случайных ID.
 */
export class AdManager {
  constructor() {
    this.rewardedReady = false;
  }

  isRewardedAvailable() {
    return Boolean(this.rewardedReady);
  }

  async showInterstitial() {
    return { shown: false, reason: "sdk_not_configured" };
  }

  async showRewarded(_placement = "extra_attempt") {
    return { rewarded: false, reason: "sdk_not_configured" };
  }
}
