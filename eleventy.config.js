export default function configureEleventy(eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "/" });

  eleventyConfig.addFilter("byOrder", function byOrder(entries) {
    return [...entries].sort((a, b) => a.data.order - b.data.order);
  });

  return {
    dir: {
      input: "src",
      includes: "_includes",
      output: "_site"
    }
  };
}
