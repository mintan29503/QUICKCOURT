import FuzzyText from "@/components/Reactbits/FuzzyText/FuzzyText";

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-black">
      <FuzzyText
        baseIntensity={0.2}
        hoverIntensity={0.5}
        enableHover={true}
        color="#ffffff"
        fontSize="15rem"
      >
        404
      </FuzzyText>
      <div className="mt-7"></div>
      <FuzzyText
        baseIntensity={0.2}
        hoverIntensity={0.5}
        enableHover={true}
        color="#ffffff"
        fontFamily="Comic Sans MS, cursive, sans-serif"
        fontSize="5rem"
        fontWeight={900}
      >
        not found
      </FuzzyText>
    </div>
  );
}
