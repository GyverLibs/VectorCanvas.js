module.exports = {
    entry: './VectorCanvas.js',
    output: {
        path: __dirname,
        filename: 'VectorCanvas.min.js',
        library: {
            type: 'module'
        }
    },
    experiments: {
        outputModule: true
    },
    mode: "production",
};