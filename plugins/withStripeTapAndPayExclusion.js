const { withProjectBuildGradle } = require('@expo/config-plugins');

const marker = '// cludify: exclude optional Stripe TapAndPay dependency';

module.exports = function withStripeTapAndPayExclusion(config) {
  return withProjectBuildGradle(config, (config) => {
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
};
