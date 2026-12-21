import signale from 'signale';

const baseConfig: signale.SignaleConfig = {
    displayTimestamp: true,
    displayFilename: true,
    displayLabel: false,
};

const logger = new signale.Signale({
    config: baseConfig
});

const specialLogger = new signale.Signale({
    config: {
        ...baseConfig,
        displayLabel: true,
        uppercaseLabel: true,
        underlineLabel: true
    }
});

const debugLogger = new signale.Signale({
    disabled: process.env.NODE_ENV === 'production',
    config: baseConfig
});

logger.error = specialLogger.error.bind(specialLogger);
logger.warn = specialLogger.warn.bind(specialLogger);
logger.fatal = specialLogger.fatal.bind(specialLogger);
logger.debug = debugLogger.debug.bind(debugLogger);

export default logger;
