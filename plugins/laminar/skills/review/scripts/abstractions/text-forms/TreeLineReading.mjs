const LINE_AFTER_THE_BRANCHES = /^(?:[\s│|]*[|+`\\]-{2,}(?=\s)\s*|[\s│|├└─]*)(\S.*)$/;

const END_OF_THE_NAME = /\s{2,}|\s+#|(?<=\/)\s/;

export const readNameOfTheTreeLine = line => LINE_AFTER_THE_BRANCHES.exec(line)?.[1].split(END_OF_THE_NAME)[0];
