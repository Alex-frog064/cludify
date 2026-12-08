const fs = require('fs/promises');
const path = require('path');
const {
  withDangerousMod,
  withProjectBuildGradle,
} = require('@expo/config-plugins');

const marker = '// cludify: exclude optional Stripe TapAndPay dependency';
const issuingR8Rule = '-dontwarn com.stripe.android.pushProvisioning.**';

function withStripeTapAndPayExclusion(config) {
  config = withProjectBuildGradle(config, (config) => {
    const { language, contents } = config.modResults;

    if (language !== 'groovy') {
      throw new Error(
        'withStripeTapAndPayExclusion requires android/build.gradle to use Groovy.'
      );
    }

    if (!contents.includes(marker)) {
      config.modResults.contents += `

${marker}
allprojects { currentProject ->
  if (currentProject.name == "stripe_stripe-react-native") {
    currentProject.configurations.configureEach {
      exclude group: "com.google.android.gms", module: "play-services-tapandpay"
    }
  }
}
`;
    }

    return config;
  });

  return config;
}

function withOptionalStripeIssuingR8Rule(config) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const proguardRulesPath = path.join(
        config.modRequest.platformProjectRoot,
        'app',
        'proguard-rules.pro'
      );
      const contents = await fs.readFile(proguardRulesPath, 'utf8');

      if (!contents.includes(issuingR8Rule)) {
        await fs.appendFile(
          proguardRulesPath,
          `\n# Stripe issuing push provisioning is not used by this app.\n${issuingR8Rule}\n`
        );
      }

      return config;
    },
  ]);
}

module.exports = function withStripeOptionalProvisioning(config) {
  return withOptionalStripeIssuingR8Rule(withStripeTapAndPayExclusion(config));
};
