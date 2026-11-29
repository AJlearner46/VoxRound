import next from "eslint-config-next";

const config = [
  ...next,
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts"] },
  {
    rules: {
      // The brief forbids emoji/bouncy UI, not apostrophes; keep copy natural.
      "react/no-unescaped-entities": "off",
    },
  },
];

export default config;
