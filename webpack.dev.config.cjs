const path = require('path');

module.exports = {
    entry: './test/script.js',
    output: {
        filename: 'script.js',
        path: path.resolve(__dirname, 'test'),
        clean: false,
    },
    devServer: {
        static: path.resolve(__dirname, 'test'),
        hot: true,
        open: true,
    },
    mode: 'development',
};