# SFe Format

> **Note**
>
> SpessaSynth SFe (with a lowercase "e") is not SFE (with an uppercase "E") by the
> [SFE Team](https://sfe-team-was-taken.github.io/SFE/). In this document, SFe always refers to the SpessaSynth format,
> and SFE only refers to the format of the SFE Team. This is not an official specification of SFE.
>
> The two formats share a name and many ideas, and SpessaSynth SFe is heavily inspired by SFE. However, they are
> different formats, and a bank created for one format is not a valid bank for the other.
>
> SpessaSynth SFe was developed from
> [What SFe 4.0 should have been](https://github.com/spessasus/soundfont-proposals/blob/main/sfe4.md) and
> [SFe 5 Proposal #1: Initial Idea](https://github.com/SFe-Team-was-taken/SFE/issues/6).

> **Status**
>
> This is draft 4 of SFe 4.0. It is not final and is subject to change. It is published for review by implementers, and
> feedback is welcome in the [issue tracker](https://github.com/spessasus/spessasynth_sfe/issues).
>
> A bank created for this draft may be played differently under a later version of this document, and nothing within the
> file distinguishes the two. Such banks should be created again once SFe 4.0 is final.
>
> Section 1.1 lists the changes of each draft.

## 1. About This Document

This document is the technical specification of SpessaSynth SFe (SF-Enhanced) version 4.0, a sound bank format that
extends the SoundFont 2.04 format. It only describes what SFe adds or changes. Everything that is not described in this
document is defined by the
[SoundFont 2.04 specification](https://musescore.org/sites/musescore.org/files/2023-01/sfspec24.pdf). A section that
extends a part of SoundFont 2 identifies that part.

### 1.1 Revision History

Drafts 1 and 2 were first published as release candidates. They were renamed to drafts on 2026-12-03, because the
format was not ready for a final version.

**Draft 4 (2027-01-02)**

_Files created for draft 3 remain valid, with the exception of samples in rare containers that section 6.3 no longer
defines (see below), but their modulators are played slightly differently. The curves A and B of section 7.3 should be
created again._

- Modulator sources are scaled as specified by SoundFont 2. The highest value of a source outputs 127/128 (7-bit) or
  16383/16384 (14-bit) and no longer exactly 1 (section 7.2). The `x` values that a custom curve reads have changed
  accordingly (sections 5.4 and 7.2.1), and with them the `x` values of the curves A and B (section 7.3).
- The output of a built-in bipolar source is no longer defined by a formula of this document. SoundFont 2 applies, and
  only the center is specified (section 7.2).
- The No Controller source is no longer described for the built-in source types. SoundFont 2 applies.
- The controllers 33 to 63 are no longer modulator sources, as specified by SoundFont 2 (section 7.4).
- A modulator with `overridingRootKey`, `exclusiveClass` or `sampleModes` as its destination must be ignored, as
  specified by SoundFont 2. Draft 3 only recommended this (sections 7.1 and 7.4).
- `scaleTuning` is read once, when the voice starts, and no longer follows its modulators during the note (section 7.1).
- The non-registered parameters of SoundFont 2 are no longer described. SoundFont 2 section 9.6 applies to them, and
  they are no longer optional. In GM, they are ignored, as every other non-registered parameter (section 11).
- In GM, the GS and XG System Exclusive messages of section 11 are no longer ignored. GM ignores only CC 0, CC 32 and
  the non-registered parameters (sections 11, 11.2.2 and 11.6).
- GS Exit sets the mode to GS and no longer to GM (section 11.1).
- In GM and GS, a part mode message selects program 0 even if it repeats a value, and the bank LSB remains unchanged.
  The part mode value is no longer stored (section 11.6).
- The data entry LSB has no effect on the non-registered parameters that set a controller (section 11.4).
- Reset All Controllers also retains the values set through non-registered parameters (section 11.5).
- A sample may also be stored as a FLAC stream (section 6.3, and the reasons in section 10.10).
- Section 6.3 defines which containers a synthesizer must decode and a writer stores. The sample data points of any
  other container are not defined. Unlike in draft 3, this includes damaged streams, Ogg Vorbis streams with floor type
  0, streams followed by other bytes, and WAV files whose `nBlockAlign` does not match the format.
- The sample rate in a container may differ from `dwSampleRate` if the sample is retuned (section 6.3).
- The reasons for the pan amount have been removed, because the amount of 500 is the amount of SoundFont 2 in another
  form. The later parts of section 10 have been renumbered.
- The names of presets, instruments, samples and curves are UTF-8 text of at most 40 bytes and no longer ASCII (sections
  5.4 to 5.6, 9.1 and 9.2).
- If bit 15 of an unknown generator is set, a reader ignores the entire zone and not only the generator (sections 5.1
  and 7.1, and the reasons in section 10.13). A writer must not set this bit for a generator of version 4.0.
- The messages that set the mode, the non-registered parameters that set a controller and the System Exclusive messages
  are recommended and no longer required (sections 11, 11.1, 11.4 and 11.6).
- CC 98 or CC 99 deselects the registered parameter, also in a synthesizer that does not support the non-registered
  parameter (section 11.4).
- Section 9 describes a second conversion, which retains the default modulators of SoundFont 2, and no longer recommends
  one of the two modes for playing SoundFont 2 files (sections 9.1 to 9.3). It also describes how a ROM sample of a
  SoundFont 2 file is played and converted (section 9.2).
- The program, the banks and the drum flags of a system reset also apply when a synthesizer starts (sections 11.1 and
  11.2.2).

**Draft 3 (2026-12-08)**

_Files created for drafts 1 and 2 are not compatible with this revision._

- The specification was rewritten in a more formal and technical style.
- The form type is `SFe4`. Drafts 1 and 2 used `sfen`, and files created for them are not SFe files (sections 4.1 and
  5.1, and the reasons in section 10.11).
- A reader must reject an SFe file whose `ifil` `wMajor` is not 4 (section 5.1). The rule about the form type of `RIFS`
  files has been removed (section 3.1).
- The file extension should be `.sf4` (section 4.1).
- Every sample is stored in a container, a WAV file or an Ogg Vorbis stream. Section 6.3 also specifies how samples in
  containers and formats that this document does not define are read, and how a writer stores them. `sm24` and ROM
  samples have been removed (sections 4.2, 6.2 and 6.3, and the reasons in section 10.10).
- The start and the end in a sample header are byte offsets for every sample, and the loop points are counted from the
  start of the sample (section 6.2).
- A sample that cannot be played is silent, and the file remains valid. This includes a sample with more than one
  channel, of which draft 2 played the first channel (section 6.3). Section 6.3 also specifies the voices and the
  exclusive class of a sample that is played as silence.
- The length of every sample is stored in `xdta` (section 5.5). Section 6.3 specifies how the length applies to the
  decoded sample data points, and section 10.10 gives the reasons.
- The stored length, and no longer the granule position of the last page, ends an Ogg Vorbis sample. Section 6.3 also
  specifies which Ogg Vorbis streams a writer stores and how a reader treats other streams.
- The SoundFont 2 limits for samples do not apply (section 6.2).
- Interpolation follows the loop at both ends, and a short loop thus does not click (section 7.1).
- `xdta` is mandatory in an SFe file and extends the sample addresses. Section 5.5 specifies how a reader treats a
  missing or unsound `xdta`.
- The text of the INFO-list chunk is UTF-8 without a length limit, and the creation date has a fixed form (section
  5.6).
- A synthesizer may set a lower limit below the audible range for the filter cutoff (section 8.1).
- The storage of samples in SoundFont 3 files is no longer defined by this document (section 9).
- The requirements of this document apply only to SFe files (section 2.1). Section 9, SoundFont 2 Interoperability,
  contains every rule for SoundFont 2 files, including the modes in which a SoundFont 2 file is played (section 9.3),
  and all of these rules are recommendations. The conversion to and from SoundFont 2 covers the sample containers, the
  loop points and the text.
- The reception of System Exclusive messages, for example by their device ID or checksum, is no longer defined (section
  11).
- Section 2.1 defines the meaning of "not defined".

**Draft 2 (2026-11-29)**

- `initialFilterFc` plus its modulators is no longer limited to the range from 1500 to 13500 before the LFO and envelope
  excursions. Only the final cutoff is limited (sections 7.1 and 8.1.2, and the reasons in section 10.9).
- The preset that replaces a missing melodic preset is selected in a new order in XG and GM2 (section 11.2.3). This was
  changed on 2026-12-01, after draft 2 was published.

**Draft 1 (2026-11-20)**

- The first published version.

## 2. Introduction

### 2.1 Scope and Intended Purpose of This Document

This document is intended for developers of software that reads, writes or plays SFe files. This document describes SFe
files only. Its requirements apply only to SFe files, and to software while it reads, writes or plays an SFe file.
Section 9 is the only section that describes how files of other formats are read, written or played, and it contains
only recommendations. This document does not define the behavior of a synthesizer that plays an SFe file and, at the
same time, a file of another format.

The terms BYTE, CHAR, WORD, SHORT, DWORD, FOURCC, chunk and sub-chunk have the same meaning as in SoundFont 2
sections 2 and 3. WORD and DWORD are unsigned. A QWORD is an unsigned 64-bit integer. All values are little-endian.

A reader is software that loads a file, a writer is software that stores one, and a synthesizer is software that
plays one. "Must" marks a requirement on a reader, a writer or a synthesizer. "Should" marks a recommendation, and
"may" marks something that is allowed.

Where this document says that something is not defined, or leaves it to the synthesizer, it sets no requirement for it.
The result may differ between synthesizers and between versions of one synthesizer, and a bank or a MIDI file should
not rely on it. A later version of this document may define it. Everything else in the file must still behave as
defined.

### 2.2 SFe Objectives

SFe extends the SoundFont 2 synthesis model and does not add a second synthesis model. Every SFe feature:

1. Extends an existing SoundFont 2 stage (an envelope, the filter, an LFO, a modulator) rather than replacing it.
2. Defaults to the SoundFont 2 behavior. An SFe generator or chunk at its default does not affect the behavior of
   SoundFont 2. The rules that SFe changes for every SFe file are listed in sections 5.5, 5.6, 6.1 to 6.3 and 7.1 to
   7.4.
3. Is generally useful, and also allows a bank to reproduce the behavior of classic General MIDI hardware.

SFe also includes the SpessaSynth extensions `DMOD` and `xdta` of SoundFont 2, which are described for SoundFont 2 files
in [soundfont-proposals](https://github.com/spessasus/soundfont-proposals). This document defines them for SFe files
(sections 5.5 and 7.3).

An SFe file differs from a SoundFont 2 file only where this document specifies a difference. If a bank does not use any
SFe feature and its samples fit a SoundFont 2 file, the bank can be written as a valid SoundFont 2 file (see section 9).

The MIDI behavior of a synthesizer (which messages it receives, and what their effect is beyond the modulators of the
bank) is outside the scope of this specification, with the exception of the part that determines how a bank sounds,
which is defined in section 11.

## 3. RIFF Structure

### 3.1 64-bit Chunk Sizes

This section extends the RIFF rules of SoundFont 2 section 3.

RIFF chunk sizes are DWORDs, which limits a file to 4 GB. An SFe file may use 64-bit chunk sizes instead. Such a file
begins with the FOURCC `RIFS` in place of `RIFF`. In a `RIFS` file, every chunk (the RIFF chunk, all `LIST` chunks and
all sub-chunks) has a 12-byte header, which contains the FOURCC followed by a QWORD size.

All other RIFF rules are unchanged. The size does not include the header or the pad byte, a chunk of odd size is
followed by one pad byte, and the data of a `LIST` chunk begins with its four-character list type.

A writer may use either form. A reader must detect the form from the first FOURCC of the file and must support both
forms.

The sample headers address more than 4 GB of sample data with the top 32 bits that are contained in `xdta` (section
5.5).

## 4. SFe RIFF File Format

### 4.1 SFe RIFF File Format Level 0

This section replaces SoundFont 2 section 4.1.

```
<SFe-form> -> RIFF ('SFe4'              ; RIFS in a file with 64-bit chunk sizes
                {
                    <INFO-list>
                    <sdta-list>
                    <pdta-list>
                }
             )
```

The RIFF chunk of an SFe file has the form type `SFe4` instead of `sfbk` (section 10.11). The purpose of the different
form type is to ensure that a SoundFont 2 reader rejects the file rather than playing it incorrectly.

The file extension should be `.sf4`. A reader must identify a file by its contents and not by its extension.

### 4.2 SFe RIFF File Format Level 1

This section extends SoundFont 2 section 4.2.

```
<INFO-list> -> LIST ('INFO'
                {
                    <ifil-ck>           ; Version, major 4
                    <isng-ck>
                    <INAM-ck>
                    [<ICRD-ck>]         ; Creation date, see section 5.6
                    [<IENG-ck>]
                    [<IPRD-ck>]
                    [<ICOP-ck>]
                    [<ICMT-ck>]
                    [<ISFT-ck>]
                    <DMOD-ck>           ; Default modulators, see section 7.3
                    [<XMOD-ck>]         ; Extended records of the default modulators
                    [<CURV-ck>]         ; Custom curves
                    <xdta-list>         ; Extended hydra, see section 5.5
                }
             )
```

The sub-chunks of the INFO-list chunk may appear in any order. If an SFe file contains more than one `DMOD`, `XMOD` or
`CURV` sub-chunk, or more than one `xdta-list` chunk, the file is not valid, and a reader must reject it.

The `pdta-list` chunk and its sub-chunks have the same layout as in SoundFont 2. Sections 5.5.1, 6.1 and 6.2 change the
meaning of some of their fields. The `sdta-list` chunk contains only the smpl sub-chunk, in which the samples are stored
in containers (section 6.3).

SFe has no ROM samples and no `sm24` sub-chunk. The sub-chunks `irom`, `iver` and `sm24` must not be written, and a
reader must ignore them.

### 4.3 SFe RIFF File Format Level 2

This section extends SoundFont 2 section 4.3.

```
<DMOD-ck> -> DMOD(<pmod-rec>)           ; The default modulators, like pmod
<XMOD-ck> -> XMOD(<xmod-rec>)           ; The extended records of DMOD
<CURV-ck> -> CURV(dwCurveCount:DWORD     ; The number of curves
                  <curv-rec>...)        ; dwCurveCount curves
<xdta-list> -> LIST ('xdta'
                {
                    <phdr-ck>           ; The nine sub-chunks of pdta, in the same order
                    <pbag-ck>
                    <pmod-ck>           ; Holds <xmod-rec> records
                    <pgen-ck>
                    <inst-ck>
                    <ibag-ck>
                    <imod-ck>           ; Holds <xmod-rec> records
                    <igen-ck>
                    <shdr-ck>
                }
             )
```

### 4.4 SFe RIFF File Format Level 3

This section extends SoundFont 2 section 4.4.

```
<xmod-rec> -> struct sfModExtension
              {
                  DWORD dwSourceCurve;
                  DWORD dwAmountCurve;
                  BYTE abyReserved[8];
              };

<curv-rec> -> struct sfCurve
              {
                  CHAR achCurveName[40];
                  WORD wPointCount;
                  struct sfCurvePoint
                  {
                      WORD x;
                      WORD y;
                  } points[wPointCount];
              };
```

## 5. The INFO-list Chunk

### 5.1 The ifil Sub-chunk

This section extends SoundFont 2 section 5.1.

An SFe file is defined as a file with the form type `SFe4`. Its `ifil` `wMajor` must be 4, and a reader must reject a
file with any other value. Because this document defines version 4.0, a writer must write a `wMajor` of 4 and a `wMinor`
of 0. Later minor versions may add generators, source types, transform types, modulator links (section 7.4), sample
containers and sub-chunks of the INFO-list chunk. New sub-chunks only ever appear in the INFO-list chunk, as allowed by
SoundFont 2 section 10.2. If the `wMinor` of a file is greater than the highest `wMinor` known to a reader, the reader
must load the file and ignore everything that is unknown to it, as specified by SoundFont 2: the generators, the source
types and the sub-chunks of the INFO-list chunk, and every modulator that uses a transform type, a source or a
destination that is unknown to the reader (section 7.4). An ignored modulator does not supersede any other modulator. If
the required flag of an unknown generator is set, the reader must also ignore the zone of the generator (section 7.1).
Section 6.3 specifies how a reader handles a sample whose container is of a type or format that this document does not
define. Unknown chunks in any other location follow the rules of SoundFont 2.

### 5.2 The isng Sub-chunk

This section extends SoundFont 2 section 5.2.

The `isng` sub-chunk of a bank created for this specification should contain the string "SFe 4".

### 5.3 The XMOD Sub-chunk

The XMOD sub-chunk is an optional sub-chunk containing the extended records of the default modulators in `DMOD`. Each
record is 16 bytes in length, and contains data according to the structure `sfModExtension`:

```
struct sfModExtension
{
    DWORD dwSourceCurve;
    DWORD dwAmountCurve;
    BYTE abyReserved[8];
};
```

The sub-chunk contains one record for each modulator of `DMOD` whose extended flag (section 5.5.1) is set, in the same
order, followed by a terminal record with zero in all fields. The fields are defined in section 5.5.1, and the records
are matched to the modulators as described in that section.

If the extended flag of a modulator of `DMOD` is set, a writer must write the XMOD sub-chunk. The extended flag of every
modulator that uses a custom curve must be set. If the XMOD sub-chunk is missing, if its size is not a multiple of 16
bytes, or if its record count does not match, every default modulator whose extended flag is set must be ignored. `DMOD`
itself retains the layout of `pmod`. Thus readers without support for the XMOD sub-chunk can still read `DMOD`.

### 5.4 The CURV Sub-chunk

The CURV sub-chunk is an optional sub-chunk containing the custom curves of the bank (section 7.2.1). It begins with the
DWORD `dwCurveCount`, which contains the number of curves, followed by that number of `sfCurve` structures of variable
length:

```
struct sfCurvePoint
{
    WORD x;
    WORD y;
};

struct sfCurve
{
    CHAR achCurveName[40];
    WORD wPointCount;
    sfCurvePoint points[wPointCount];
};
```

Curves are numbered from 0 in the order in which they are stored. A curve may be stored even if no modulator uses it,
and a reader must keep it.

The character field `achCurveName` contains the name of the curve in UTF-8 (section 5.6), terminated by a zero valued
byte unless it fills all 40 bytes. Curve names need not be unique and may be empty.

The WORD `wPointCount` must be at least 2. The `x` values range from 0 to 16384 and must never decrease from one
point to the next. The `y` values range from 0 to 16384.

An `x` of 16384 is the end of the range. For example, the points (0, 0) and (16384, 16384) define the linear curve, in
which a source value `x` outputs `x / 16384`. The highest value of a 7-bit source is an `x` of 16256 (section 7.2.1).
Thus a curve that outputs exactly 1 at this value has a `y` of 16384 at an `x` of 16256. If the direction is negative, a
source reaches an `x` of 16384 at its lowest value, because a source value of 0 becomes 16384.

If a curve does not comply with these rules, the curve is invalid, but it retains its number. If a modulator refers to
an invalid curve, or to a curve number greater than or equal to `dwCurveCount`, the modulator must be ignored.

The size of the sub-chunk must be exactly 4 bytes for `dwCurveCount` plus the size of every curve counted by
`dwCurveCount`. If the sub-chunk ends before all `dwCurveCount` curves are read, or if it contains bytes after the last
curve, the sub-chunk is malformed. An SFe file with a malformed `CURV` sub-chunk is not valid, and a reader must reject
it.

### 5.5 The xdta-list Chunk

The `xdta-list` chunk is a mandatory `LIST` chunk within the INFO-list chunk. If the `xdta-list` chunk is missing, the
file is not valid, and a reader must reject it. The chunk is taken from the
[SoundFont 2 extended limits proposal](https://github.com/spessasus/soundfont-proposals/blob/main/extended_limits.md).
SFe retains its sub-chunks, uses records of 16 bytes in its `pmod` and `imod` sub-chunks (section 5.5.1) and adds the
sample addresses and the length of each sample (section 6.3). A reader must read the `xdta-list` chunk. The `xdta-list`
chunk extends the following SoundFont 2 limits:

- Names of presets, instruments and samples may be up to 40 bytes in length (section 5.6).
- The bag indices of the preset and instrument headers, the generator and modulator indices of the bags, and
  `wSampleLink` are 32 bits wide.
- The sample addresses `dwStart` and `dwEnd` are 64 bits wide.

The `instrument` and `sampleID` generators remain 16 bits wide. A zone refers to an instrument or a sample beyond the
first 65536 with the generators `instrumentMSB` and `sampleIDMSB` (section 7.1.1). `wSampleLink` is nevertheless 32 bits
wide, to allow an editor to link any two samples.

The chunk must contain nine sub-chunks in the following order, each with the same record size as its counterpart in
`pdta`. The exceptions are `pmod` and `imod`, whose records are 16 bytes in length (section 5.5.1). `phdr`, `pbag`,
`inst`, `ibag` and `shdr` contain one record for each record of their counterpart, including the terminal record. `pmod`
and `imod` contain one record for each modulator whose extended flag is set, plus the terminal record (section 5.5.1),
and `pgen` and `igen` contain only the terminal record:

| Sub-chunk | Fields used                                                                                                                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `phdr`    | `achPresetName`: bytes 21 to 40 of the name. `wPresetBagNdx`: the top 16 bits.                                                                                                        |
| `pbag`    | `wGenNdx` and `wModNdx`: the top 16 bits.                                                                                                                                             |
| `pmod`    | The extended modulator records (below).                                                                                                                                               |
| `pgen`    | Only the terminal record.                                                                                                                                                             |
| `inst`    | `achInstName`: bytes 21 to 40 of the name. `wInstBagNdx`: the top 16 bits.                                                                                                            |
| `ibag`    | `wInstGenNdx` and `wInstModNdx`: the top 16 bits.                                                                                                                                     |
| `imod`    | The extended modulator records (below).                                                                                                                                               |
| `igen`    | Only the terminal record.                                                                                                                                                             |
| `shdr`    | `achSampleName`: bytes 21 to 40 of the name. `wSampleLink`: the top 16 bits. `dwStart` and `dwEnd`: the top 32 bits. `dwSampleRate`: the length of the sample, in sample data points. |

All other fields must be written as 0, and a reader must ignore them. In the terminal record of `shdr`, every field of
`xdta` must be written as 0, and a reader must ignore these fields. A name continues in `xdta` only if it is longer than
20 bytes. A reader uses the `pdta` half of the name up to its first zero byte, or all 20 bytes if it contains no zero
byte. Only in the second case, the reader appends the `xdta` half, up to its first zero byte, or all 20 bytes if it
contains no zero byte. If the `pdta` half contains a zero byte, the name ends there, and the `xdta` half is ignored. The
two halves must be joined before the name is decoded, because a UTF-8 character may be divided between them. An index is
`(top << 16) | bottom`, with the bottom 16 bits in `pdta`, and a sample address is `(top << 32) | bottom`, with the
bottom 32 bits in `pdta`.

Every rule of SoundFont 2 about these indices applies to the combined index. This includes the checks of the terminal
records against the sizes of the bag, generator and modulator sub-chunks. Thus a reader must not check the 16-bit values
of `pdta` alone.

If the nine sub-chunks are not all present in this order, or if `phdr`, `pbag`, `inst`, `ibag` or `shdr` differs in size
from its `pdta` counterpart, the `xdta-list` chunk is structurally unsound. A file with such a chunk is not valid, and a
reader must reject it, because its samples could refer to the wrong data. A reader must ignore sub-chunks after `shdr`
and the contents of `pgen` and `igen`.

#### 5.5.1 The Extended Modulator Records

If bit 15 (0x8000) of the transform enumerator (`sfModTransOper`) of a modulator is set, the modulator has an extended
record. This bit is termed the extended flag. The transform itself is contained in the lower 15 bits. Because only some
modulators require a record, the records are sparse.

If a modulator uses a custom curve, its extended flag must be set. A modulator uses a custom curve if its source or its
amount source has the source type 4 (section 7.2.1). If a modulator uses a custom curve and its extended flag is not
set, the modulator must be ignored.

The `pmod` and `imod` sub-chunks of `xdta` contain one `sfModExtension` record (section 5.3) for each modulator of their
`pdta` counterpart whose extended flag is set, followed by a terminal record with zero in all fields. A modulator whose
extended flag is not set has no record.

A reader matches the records to the modulators in order. It processes the modulators of the `pdta` sub-chunk in order,
without the terminal record, and assigns the next record to every modulator whose extended flag is set. This includes a
modulator that the reader ignores for another reason (an unknown destination, for example). Thus all readers match the
records in the same manner. The number of records without the terminal record must be equal to the number of modulators
whose extended flag is set. If the numbers are not equal, or if the size of the sub-chunk is not a multiple of 16 bytes,
the records cannot be matched, and every modulator of that sub-chunk whose extended flag is set must be ignored.

- If the source of the modulator is of type 4 (section 7.2.1), the DWORD `dwSourceCurve` contains the index into the
  CURV sub-chunk of the curve used by the source. Otherwise, it must be 0.
- The DWORD `dwAmountCurve` is defined in the same manner for the amount source of the modulator.
- A reader must ignore an index whose source is not of type 4. If the other source is of type 4, the modulator is kept.
- The 8 bytes of `abyReserved` are reserved for later versions. Writers must write 0. If a reader encounters a non-zero
  byte, it must ignore that modulator, because a later version may have changed the effect of the modulator. The record
  is still assigned to the modulator.
- If the reason why a modulator has a record is unknown to a reader, the reader must ignore the modulator, and the
  record is still assigned to the modulator. In version 4.0, the only reason is a custom curve. Thus a modulator whose
  extended flag is set and which has no source of type 4 is ignored. A later minor version may assign records to other
  modulators in the same manner, and the records of the other modulators still match.

### 5.6 The Text Sub-chunks

This section extends SoundFont 2 sections 5.2, 5.3, 5.6 to 5.11, 7.2, 7.6 and 7.10.

The sub-chunks `isng`, `INAM`, `ICRD`, `IENG`, `IPRD`, `ICOP`, `ICMT` and `ISFT` contain UTF-8 text of any length,
whereas SoundFont 2 specifies ASCII and limits the length. A writer must terminate the text with one or two zero bytes,
so that the size of the sub-chunk is even.

A reader must use the text up to its first zero byte, or the entire text if it contains no zero byte. Bytes that are not
valid UTF-8 should be displayed as replacement characters (U+FFFD), and the file remains valid.

The `ICRD` sub-chunk contains the date on which the bank was created. A writer must use one of two forms: `YYYY-MM-DD`,
or `YYYY-MM-DDThh:mm:ssZ` with the time in UTC. A reader must interpret any other value as an unknown date. If the date
is not known, a writer must omit the `ICRD` sub-chunk and must not write the current date in its place.

The names of presets, instruments, samples and curves are also UTF-8 text, whereas SoundFont 2 specifies ASCII. A name
has at most 40 bytes, and a character outside ASCII has more than one byte. If a name is longer, a writer must truncate
it, and must not truncate it within a character. Bytes of a name that are not valid UTF-8 should be displayed as
replacement characters (U+FFFD), and the file remains valid.

## 6. The pdta-list Chunk

### 6.1 The PHDR Sub-chunk

This section extends SoundFont 2 section 7.2.

In an SFe file, the WORD `wBank` of each preset header contains three values:

| Bits | Value                 |
| ---- | --------------------- |
| 0-6  | bank MSB (MIDI CC 0)  |
| 7    | the drum flag         |
| 8-14 | bank LSB (MIDI CC 32) |
| 15   | reserved              |

If the drum flag is set, the preset is a percussion preset, and is selected for a percussion channel in the same manner
as a preset at bank 128 in SoundFont 2. The drum flag may be combined with any bank MSB and bank LSB, and section 11.2
defines how such a preset is selected. Bit 15 must be written as 0 and must be ignored when read.

For example, a preset with a bank MSB of 0 and a bank LSB of 66 would have a `wBank` value of 0x4200, and a drum preset
with a bank MSB of 0 and a bank LSB of 0 would have a `wBank` value of 0x0080.

The SoundFont 2 rule that a preset with a `wBank` value greater than 128 cannot be played does not apply.

### 6.2 The SHDR Sub-chunk

This section extends SoundFont 2 section 7.10.

In an SFe file, a sample header refers to a container (section 6.3), and the following fields differ from SoundFont 2:

- `dwStart` contains the offset, in bytes, of the first byte of the container within the smpl sub-chunk, and `dwEnd`
  contains the offset, in bytes, of the first byte following the container. The top 32 bits of both offsets are in
  `xdta` (section 5.5).
- `dwStartloop` and `dwEndloop` contain the index, in sample data points, from the first sample data point of the
  decoded sample to the loop start and the loop end.
- `dwSampleRate` contains the sample rate at which the decoded sample data points are played. If `dwSampleRate` is 0,
  the sample is played as silence (section 6.3). The `dwSampleRate` field of `xdta` contains the length of the sample
  instead (section 5.5).
- Bit 4 (0x10) and bit 15 (the ROM flag) of `sfSampleType` must be written as 0 and must be ignored when read.

The limits that SoundFont 2 specifies for samples do not apply: the minimum length of 48 sample data points, the minimum
loop size of 32 sample data points, the 8 valid sample data points on each side of the loop, and the sample rates from
400 to 50000 Hz. Section 8.1.1 defines how sample points that do not fit the sample are played. The length of a sample,
including a length less than 2, is specified in section 6.3.

A synthesizer must not use the sample links. Every zone is played independently, with its own generators, and
`wSampleLink` and the left, right and linked bits of `sfSampleType` only provide information to an editor. The two zones
of a stereo pair are not connected. Thus the pitch of the left sample is not controlled by the generators of the right
sample.

### 6.3 Sample Containers

This section replaces SoundFont 2 sections 6.1 to 6.3.

Every sample of an SFe file is stored in a container within the smpl sub-chunk. A container is a complete audio file.
SFe 4.0 defines three types of container, the WAV file, the FLAC stream and the Ogg Vorbis stream. The first four bytes
of a WAV file are `RIFF`, the first four bytes of a FLAC stream are `fLaC`, and the first four bytes of an Ogg Vorbis
stream are `OggS`. An Ogg stream in another format, such as Opus or FLAC, or a RIFF file with a form type other than
`WAVE`, is a container of another type.

A container is termed a defined container if all of the following apply:

- The container is a WAV file or a FLAC stream in one of the formats listed below, or an Ogg Vorbis stream.
- The number of channels in the container is 1.
- A WAV file contains a `fmt ` chunk and a `data` chunk, and its `nBlockAlign` is `wBitsPerSample` divided by 8.
- An Ogg Vorbis container consists of one complete and valid stream and no other bytes. The stream is a single logical
  stream, not a chained or multiplexed stream, and its first sample data point has the granule position 0. The stream
  does not use floor type 0, which some decoders do not support.
- A FLAC container consists of one complete stream that is valid as specified by RFC 9639 and uses no value that RFC
  9639 reserves, and no other bytes. Every frame has the bit depth, the number of channels and the sample rate of the
  streaminfo metadata block. The number of sample data points and the MD5 checksum in this block are correct, or 0,
  which indicates that the value is not known.

The following rules apply when a sample is read and played:

- A synthesizer must decode every defined container.
- A reader must accept a container at any offset within the smpl sub-chunk. Several sample headers may refer to the same
  container. Bytes that no sample header refers to are ignored.
- If the container of a sample has a number of channels other than 1, the sample is played as silence.
- A reader must ignore the sample rate within the container. The decoded sample data points are played unchanged at
  `dwSampleRate`, without prior resampling.
- The length of a sample, in sample data points, is contained in `xdta` (section 5.5). The sample starts at its first
  decoded sample data point and ends after that number of sample data points. These are the start and the end to which
  the address offset generators and section 8.1.1 refer.
- The range of the length is from 0 to 4294967295, the entire range of a DWORD. If the length of a sample is less than
  2, and the sample is not played as silence, the playback of the sample is not defined.
- A reader must discard the decoded sample data points beyond the length. If fewer sample data points are decoded than
  the length, the missing sample data points are interpreted as 0.
- The 46 zero valued sample data points specified by SoundFont 2 are not necessary.
- Decoded values less than -1 or greater than 1 must be kept, and NaN and infinity are interpreted as 0.
- A reader may decode a container that is not a defined container, or a part of it. The sample data points decoded from
  such a container are not defined, and the other rules for reading and playing a sample apply to the container.
- If a reader does not decode such a container, or if the container of a sample cannot be decoded or does not lie within
  the smpl sub-chunk, the sample is played as silence, and the file remains valid.
- If a sample is played as silence, no voice is started for the sample. A zone that refers to the sample still
  terminates the other voices of its exclusive class at the note-on, as a voice of that zone would.

The following rules apply to a writer, with the exception below:

- Every sample must be stored in a defined container. The choice between the types and the formats is left to the
  writer.
- Each container must be stored at an even byte offset within the smpl sub-chunk, with one pad byte of 0 following a
  container of odd length.
- The length of a sample must not be greater than the number of sample data points within its container. For an Ogg
  Vorbis stream, this number is the granule position of its last page.
- The same sample rate should be stored in the container and in `dwSampleRate`, unless the sample is retuned through
  `dwSampleRate` alone (section 10.10), or the container cannot contain the sample rate. The range of the sample rate
  of a FLAC stream is from 1 to 1048575 Hz.

If software that reads a file and writes it again cannot decode the container of a sample, if the container has a number
of channels other than 1, or if the container is a WAV file or a FLAC stream in a listed format or an Ogg Vorbis stream,
the software may store the container unchanged. Such a container is termed a preserved container. A preserved container
does not have to be a defined container. The software may store the loop points and the length of the sample as they
were read, even if the length is greater than the number of sample data points within the container. If the software
cannot decode the container, or if the container has a number of channels other than 1, the length of the sample is left
to the software. This is the only exception to the rules for writers in this section.

The formats of a WAV file that SFe 4.0 defines are the following, as indicated by `wFormatTag` and `wBitsPerSample` in
its `fmt ` chunk:

| `wFormatTag` | `wBitsPerSample` | Sample data points     | Value of a point `v` |
| ------------ | ---------------- | ---------------------- | -------------------- |
| 1            | 8                | Unsigned integers      | `(v - 128) / 128`    |
| 1            | 16               | Signed integers        | `v / 2^15`           |
| 1            | 24               | Signed integers        | `v / 2^23`           |
| 3            | 32               | Floating point numbers | `v`                  |

The `wFormatTag` may also be 0xFFFE (`WAVE_FORMAT_EXTENSIBLE`), in which case the first two bytes of `SubFormat` are
used in its place. `wValidBitsPerSample` must be ignored.

A reader must use only the `fmt ` and `data` chunks of a WAV file and must ignore all other chunks, including the loops
in a `smpl` chunk. If there are several `fmt ` or `data` chunks, the first of each is used. The `fmt ` and `data` chunks
may appear in any order. The chunk sizes within a WAV file are always DWORDs, even if the SFe file is a `RIFS` file. The
size of the `RIFF` chunk of a WAV file must be ignored. If a `data` chunk extends beyond `dwEnd`, it is interpreted as
ending at `dwEnd`. An incomplete last sample data point is ignored.

A FLAC stream is a FLAC bitstream as specified by [RFC 9639](https://www.rfc-editor.org/rfc/rfc9639), not stored within
an Ogg stream. A FLAC stream contains at least one sample data point, whereas the `data` chunk of a WAV file may be
empty. The formats of a FLAC stream that SFe 4.0 defines are 8, 16 and 24 bits per sample. The sample data points are
signed integers at each of these sizes, whereas an 8-bit WAV file contains unsigned integers. The value of a point `v`
is `v / 2^(n - 1)`, where `n` is the number of bits per sample.

When a FLAC stream that is a defined container is decoded, only the streaminfo metadata block must be used, and the
contents of all other metadata blocks must be ignored.

## 7. Enumerators

### 7.1 Generator and Modulator Destination Enumerators

This section extends SoundFont 2 section 8.1.

SoundFont 2 defines generators up to 60 (`endOper`). SFe defines the generators 61 to 89. These generators must be
handled as SoundFont 2 value generators, and are valid modulator destinations. The generators 90 and 91 extend
`instrument` and `sampleID` instead (below).

Bit 15 (0x8000) of the generator enumerator (`sfGenOper`) is termed the required flag. The number of the generator is
contained in the lower 15 bits. Thus 0x8034 is the generator 52 with the required flag set. Two generators of a zone
that have the same number are the same generator, even if the required flag is set in only one of them, and the first
generator is ignored, as specified by SoundFont 2 sections 7.5 and 7.9. If a generator is known to a reader, its
required flag has no effect.

If a zone contains a generator that is unknown to a reader and whose required flag is set, the reader must ignore the
entire zone, even if the zone also contains the same generator without the flag. If this zone is a global zone, the
reader must ignore every zone of its instrument or preset. The instrument or preset itself remains in the bank, even if
all of its zones are ignored. Thus the selection of a preset (section 11.2.3) is not affected. If the required flag of
an unknown generator is clear, the reader ignores only the generator. The generators that SoundFont 2 specifies as
unused or reserved are unknown generators. A generator after `instrument` or `sampleID` is ignored (section 7.1.1), and
its required flag has no effect.

Because the generators of version 4.0 are known to every reader, a writer must not set the required flag of these
generators. A later minor version may define generators for which the required flag can be set, for example to specify
when a zone is played (section 10.13). If a writer discards an unknown generator of a file that was read, and the
required flag of the generator is set, the writer must also discard every zone that is ignored because of the generator.
If no zone of an instrument other than the global zone is left, the writer should also discard the instrument and every
preset zone that refers to the instrument. If no zone of a preset other than the global zone is left, the writer should
also discard the preset, because SoundFont 2 sections 7.2 and 7.6 specify that every preset and instrument has at least
one zone, and a global zone alone plays nothing.

The destination of a modulator contains only the number of a generator, because bit 15 of the destination indicates a
link (section 7.4).

The generators `filterType`, `modLfoWaveform`, `vibLfoWaveform` and `ignoreNoteOff` are only valid at the instrument
level and must be ignored in preset zones. If the destination of a modulator in a preset zone is only valid at the
instrument level, the modulator must also be ignored. This applies to the four generators above and to the SoundFont 2
generators that are only valid at the instrument level.

The four generators are enumerations. If a stored value is not one of the defined values, it must be interpreted as the
default, so that a reader of this version plays a value defined by a later version as the default and not as a
neighboring value. The default replaces such a stored value before the modulators are added. If one of the four
generators is the destination of a modulator, the value after the modulators is limited to the range of the generator
and truncated toward zero. Like most other generators, the four generators follow their modulators during the note.

Some SoundFont 2 generators do not respond to modulators in the same manner as the other generators:

- The modulators of the address offsets (`startAddrsOffset`, `endAddrsOffset`, `startloopAddrsOffset`,
  `endloopAddrsOffset` and their coarse forms) are read once, when the voice starts. A change during the note has no
  effect. Each of these generators is truncated toward zero after its modulators are added, before a coarse value is
  multiplied by 32768. SoundFont 2 section 8.1.1 permits only value generators as the destination of a modulator. The
  address offsets are the only SoundFont 2 sample generators that are excepted from this rule, because existing banks
  modulate the address offsets.
- The modulators of `scaleTuning`, which SoundFont 2 marks as non-real-time, are also read once, when the voice starts.
  A change during the note has no effect.
- If the destination of a modulator is `overridingRootKey`, `exclusiveClass` or `sampleModes`, the modulator must be
  ignored, as specified by SoundFont 2 section 8.1.1.
- If the destination of a modulator is `keyRange`, `velRange`, `keynum`, `velocity`, `instrument`, `sampleID`,
  `instrumentMSB` or `sampleIDMSB`, the modulator must be ignored. These generators select the zone or initialize the
  voice before its modulators are evaluated.

In SFe files, the range of two SoundFont 2 generators is wider. The range of `exclusiveClass` is from 0 to 32767,
whereas the SoundFont 2 range ends at 127. The range of `fineTune` is from -12700 to 12700 cents, whereas the
SoundFont 2 range is from -99 to 99 cents.

The scope of `exclusiveClass` is the MIDI channel, whereas the SoundFont 2 scope is the preset. A voice with a class
other than 0 terminates every voice of the same class that sounds on its channel, including a voice that was started
before a Program Change. Voices started by the same note-on do not terminate each other. The terminated voice should
receive a very short release and should not stop immediately.

Generator sums saturate. The instrument value plus the preset value must be limited to the range from -32768 to 32767.
The outputs of all modulators of the generator are then added to that value without a limit in between, and only the
final sum is limited to the range from -32768 to 32767. Thus the order of the modulators never affects the result. The
limits of a generator are applied once, to that final sum. `initialFilterFc` is the exception: its range from 1500 to
13500 is not applied, and only the final cutoff frequency is limited (section 8.1.2). For the delay, attack, hold and
fade times below, the lower limit is -32768. Thus the zero time rule applies to the final sum.

In SFe files, all delay, attack, hold and fade times follow the convention that SoundFont 2 specifies for its delay,
attack and hold times, in which -32768 indicates zero time. This convention applies to the SoundFont 2 generators
`delayModLFO`, `delayVibLFO`, `delayModEnv`, `attackModEnv`, `holdModEnv`, `delayVolEnv`, `attackVolEnv` and
`holdVolEnv`, and to the SFe generators `fadeModLFO`, `fadeVibLFO`, `delayModEnv2`, `attackModEnv2`, `holdModEnv2` and
`delayVoice`:

- The value is taken after the preset offset and the modulators are added, and before key scaling (`keynumToModEnvHold`,
  `keyNumToModEnv2Hold` and `keynumToVolEnvHold`).
- A value of -32768 indicates exactly zero time.
- A value from -32767 to -12001 must be interpreted as -12000, as in the SoundFont 2 table. Thus a negative preset
  offset or modulator only makes these times shorter than 1 ms if the sum reaches -32768.
- The defaults of the SoundFont 2 generators are not changed.

If a time other than zero time is shorter than the period at which a synthesizer updates its envelopes and LFOs, the
synthesizer may round that time.

> **Important**
>
> A synthesizer must play -32768 as zero time in an SFe file, and not as 1 ms.

If `delayVolEnv` and `attackVolEnv` both indicate zero time (-32768), the voice must start at its peak level, without a
fade in. A value of -12000 indicates 1 ms and not zero time.

In SFe files, the "100% change" to which the decay and release times of the Volume Envelope refer is 960 cB, whereas
SoundFont 2 specifies 100 dB. A `sustainVolEnv` value greater than 960 is interpreted as 960, for the sustain level and
for the decay toward it.

In SFe files, `sampleModes` is an enumeration of the entire value, whereas SoundFont 2 interprets its two lowest bits as
flags:

- **0, 1 and 3** are defined as in SoundFont 2.
- **2, start on release.** SoundFont 2 interprets this value as no loop. The voice is silent until it is released, and
  its envelopes and LFOs run from the note-on. When the voice is released (at the note-off, or later when the sustain
  pedal or All Notes Off releases it), the sample starts from its start point (the first sample data point plus the
  offsets) and is played once, without looping. Because the Volume Envelope of the voice is then in its release phase,
  the release time limits how much of the sample is heard. If `ignoreNoteOff` is 1 when the note-off arrives, the sample
  never starts and the voice ends at that note-off.
- **4, alternating loop.** The playback position moves forward from the loop start point (`dwStartloop` plus its
  offsets) to the sample data point before the loop end (`dwEndloop` minus 1, plus its offsets), then backward to the
  loop start point, and repeats. Each turn point is played once. Thus a round trip of the loop consists of
  `2 * (end - start - 1)` sample data points, where `end` is exclusive as in SoundFont 2. The sample data points are
  played as stored in both directions. The voice also loops during the release phase, as with the value 1. A loop of a
  single sample data point is played as with the value 1.
- **Any other value** must be interpreted as 0.

The `sampleModes` value is read once, when the voice starts.

Beyond a turn point, and beyond the end of a forward loop while it loops, interpolation must use the sample data points
that the playback position reaches next, and not the sample data points stored beyond the loop. After the first pass,
interpolation before the loop start must use the sample data points that the playback position has just passed. Thus a
short loop does not click.

> **Note**
>
> The value 2 was introduced by Polyphone.

The `initialAttenuation` generator is expressed in true centibels, the same unit as `gain` and as the amounts of the
modulators with `initialAttenuation` as their destination. An SFe synthesizer does not scale it. SoundFont 2 also
specifies centibels, but SoundFont 2 banks follow the EMU8000, which plays the value at 0.4 times its size. Thus
SoundFont 2 banks contain a value that is 2.5 times as large. Section 9 recommends how the value is converted for
SoundFont 2 files. The limits of the generator with its modulators are 0 to 1440 cB. SoundFont 2 limits the value to
1440 in its own unit, which is 576 cB. Thus a converted bank remains within the range, and a bank created for SFe can
use the entire range.

#### 7.1.1 Generator Enumerators Defined

##### 61 filterType

This enumerator indicates the response of the voice filter.

- A value of 0 indicates the lowpass filter of SoundFont 2. SoundFont 2 only idealizes this filter, and SFe defines it
  as the second order response below.
- A value of 1 indicates a highpass filter.
- A value of 2 indicates a bandpass filter.
- A value of 3 indicates a peak filter.
- A value of 4 indicates a notch filter.

All other filter parameters affect every type in the same manner: `initialFilterFc`, `initialFilterQ`, `filterQOffset`,
`maxFilterFc`, their modulators, the LFOs and the Modulation Envelopes.

The responses are defined as follows, where `s` is the Laplace variable, `w` is the cutoff frequency, `Q` is the linear
Q and `D = s^2 + w * s / Q + w^2`:

| Type     | Response          | Notes                                        |
| -------- | ----------------- | -------------------------------------------- |
| lowpass  | `w^2 / D`         | The SoundFont 2 filter.                      |
| highpass | `s^2 / D`         |                                              |
| bandpass | `w * s / D`       | Gain Q at the cutoff.                        |
| peak     | `(w^2 - s^2) / D` | Gain 2 * Q at the cutoff and 1 at both ends. |
| notch    | `(w^2 + s^2) / D` | A zero at the cutoff.                        |

A synthesizer may realize these responses in any manner that approximates them closely. The bilinear transform with a
prewarped cutoff is recommended and is close enough. The filter should remain stable at every resonance allowed by this
section, and a synthesizer may limit Q where it cannot compute a higher Q stably.

The linear Q is `10^((r - 30.1) / 200)`, where `r` is the resonance in centibels (see `filterQOffset`). With this
definition of Q, an `r` of 0 results in a Butterworth response with no peak, and the lowpass peak is about 3 dB below
the literal wording of SoundFont 2.

The response is scaled by `10^(-q / 400)`, the SoundFont 2 DC gain reduction of half the resonance (`q / 20` dB), where
`q` is the part of `r` that is determined by `initialFilterQ` (see `filterQOffset`). `filterQOffset` does not change the
gain. The scaling applies to every type and scales the entire response. For example, the ends of the peak and notch
filters are at `-q / 20` dB.

For every type, `initialFilterFc`, its modulators and the excursions of the LFOs and the Modulation Envelopes are summed
without a limit in between. Thus a downward modulator still has an effect when the other terms raise the sum above 13500
(section 10.9). Only the final cutoff is limited. It has no lower limit, and it should be limited to 0.45 times the
sample rate of the synthesizer, because a digital filter cannot follow the response above that frequency.

SoundFont 2 states that the filter does not affect the signal when the cutoff exceeds 20 kHz and the Q is zero. Thus a
synthesizer may omit the lowpass filter if the cutoff after the ceiling of `maxFilterFc` (section 8.1.2, step 3), before
the limit for the sample rate, is greater than or equal to 13500 absolute cents and `r` is 0. In this case, the gain
reduction of `q` still applies. The other types must always be computed, because a highpass or bandpass filter is not
neutral at 13500 absolute cents.

##### 62 maxFilterFc

This is the highest cutoff frequency, in absolute cents, that the voice filter can reach.

This ceiling applies to the final cutoff (`initialFilterFc` plus its modulators, the LFOs and the Modulation Envelopes),
before the filter is computed. The default value of 13500 indicates no ceiling. The final cutoff then has no limit other
than the limit for the sample rate (see `filterType`).

For example, if the ceiling were 9000, neither the velocity nor an envelope could open the filter beyond about 1.5 kHz.

##### 63 filterQOffset

This is an offset, in centibels, which is added to the resonance of the voice filter. The resonance is:

```
q = clamp(initialFilterQ + its modulators, 0, 960)
r = q + clamp(filterQOffset + its modulators, -960, 960)
```

This generator allows a Q lower than 0.707 (a negative `r`) and a resonance above the SoundFont 2 maximum. It applies to
every filter type, and the sum is not limited further. Unlike `initialFilterQ`, this generator does not change the gain
of the filter: the DC gain reduction of section 7.1.1 is `q / 20` dB, regardless of `r`. Thus the resonance is changed
without lowering the level.

> **Note**
>
> For a negative `r`, the response falls off from about `w * Q`. Thus at -300, the response begins to fall off more than
> 5 octaves below the cutoff frequency. Above 960, the filter rings for a very long time.

##### 64 vibLfoToFilterFc

This is the degree, in cents, to which a full scale excursion of the Vibrato LFO influences the filter cutoff frequency.
Its effect is identical to the effect of `modLfoToFilterFc` for the Modulation LFO.

##### 65 vibLfoToVolume

This is the degree, in centibels, to which a full scale excursion of the Vibrato LFO influences the volume. Its effect
is identical to the effect of `modLfoToVolume` for the Modulation LFO.

##### 66 modLfoToAmplitude

This is the degree, in 0.1 % units, to which the Modulation LFO changes the amplitude of the voice linearly.

The two linear depths (66 and 67) are summed before a single limit is applied. The output of the voice is multiplied by:

```
clamp(1 + lfo_mod * modLfoToAmplitude / 1000 + lfo_vib * vibLfoToAmplitude / 1000, 0, 2)
```

where `lfo_mod` and `lfo_vib` are the LFO outputs from -1 to 1 after the LFO delay and fade. A depth of 1000 varies the
voice from silence to twice its amplitude, and a negative depth begins with a decrease in amplitude.

This factor is applied together with the Volume Envelope, after the filter. It is separate from the centibel depths
(`modLfoToVolume`, `vibLfoToVolume`).

##### 67 vibLfoToAmplitude

This generator is identical to `modLfoToAmplitude`, with the exception that it applies to the Vibrato LFO.

##### 68 fadeModLFO

This is the time, in absolute timecents, during which the output of the Modulation LFO ramps linearly from zero to full
scale, beginning at the end of its delay (`delayModLFO`). This ramp scales all depths of the Modulation LFO. The default
value of -32768 indicates zero time, and thus no fade.

##### 69 fadeVibLFO

This generator is identical to `fadeModLFO`, with the exception that it applies to the Vibrato LFO and `delayVibLFO`.

##### 70 modLfoWaveform

This enumerator indicates the waveform of the Modulation LFO.

The output is defined as follows, where `p` is the position in the cycle, from 0 up to but not including 1:

| Value | Waveform                 | Output                                                                |
| ----- | ------------------------ | --------------------------------------------------------------------- |
| 0     | The SoundFont 2 triangle | `4p` for `p < 0.25`, `2 - 4p` for `p < 0.75`, `4p - 4` from there on. |
| 1     | A rising sawtooth        | `2p` for `p < 0.5`, `2p - 2` from there on.                           |
| 2     | A sine                   | `sin(2 * pi * p)`                                                     |
| 3     | A square wave            | 1 for `p < 0.5`, -1 from there on.                                    |

Every waveform is at zero and rising at `p = 0`, with the exception of the square wave, which begins at 1. The LFO
starts at the position specified by the start phase (`modLfoStartPhase`).

##### 71 vibLfoWaveform

This generator is identical to `modLfoWaveform`, with the exception that it applies to the Vibrato LFO.

##### 72 modLfoStartPhase

This is the position in its cycle, in degrees, at which the Modulation LFO starts: `p = modLfoStartPhase / 360`, where
`p` is defined as in `modLfoWaveform`. A value of 0 indicates the SoundFont 2 start, and a value of 360 is identical
to 0. For the triangle and the sine, a value of 90 indicates a start at the peak, 180 at zero and falling, and 270 at
the trough.

The value is read once, when the voice starts. The preset offset and the modulators are added to it as for any other
generator, and the sum is limited to the range from 0 to 360, not wrapped. For example, an instrument value of 270 plus
a preset value of 180 would result in 360, which is identical to 0.

##### 73 vibLfoStartPhase

This generator is identical to `modLfoStartPhase`, with the exception that it applies to the Vibrato LFO.

##### 74 modEnv2ToPitch

This is the degree, in cents, to which a full scale excursion of the second Modulation Envelope influences pitch. It is
applied in the same manner as `modEnvToPitch`.

##### 75 modEnv2ToFilterFc

This is the degree, in cents, to which a full scale excursion of the second Modulation Envelope influences the filter
cutoff frequency. It is applied in the same manner as `modEnvToFilterFc`.

##### 76 to 83 The Second Modulation Envelope

These are the parameters of the second Modulation Envelope. Each parameter is defined in the same manner as the
generator of the first Modulation Envelope in the same row:

| #   | Generator              | SoundFont 2 equivalent |
| --- | ---------------------- | ---------------------- |
| 76  | `delayModEnv2`         | `delayModEnv`          |
| 77  | `attackModEnv2`        | `attackModEnv`         |
| 78  | `holdModEnv2`          | `holdModEnv`           |
| 79  | `decayModEnv2`         | `decayModEnv`          |
| 80  | `sustainModEnv2`       | `sustainModEnv`        |
| 81  | `releaseModEnv2`       | `releaseModEnv`        |
| 82  | `keyNumToModEnv2Hold`  | `keynumToModEnvHold`   |
| 83  | `keyNumToModEnv2Decay` | `keynumToModEnvDecay`  |

Only the defaults differ from the first Modulation Envelope (see section 7.1.2). The lower limit of -32768 of the delay,
attack and hold times applies to both envelopes (section 7.1).

The second Modulation Envelope is independent of the first. Thus a zone can have separate pitch and filter envelopes. If
`modEnv2ToPitch` and `modEnv2ToFilterFc` are 0 (the default), the second Modulation Envelope has no effect, and a
synthesizer may omit its computation.

##### 84 decay2VolEnv

This is the time, in absolute timecents, of a second decay segment of the Volume Envelope. It is measured in the same
manner as `decayVolEnv`, as the time for a change of 960 cB (section 7.1).

After the decay reaches `sustainVolEnv`, the level continues in a straight line in centibels to the end level,
`sustainVolEnv + sustain2VolEnv`, which is limited to the range from 0 to 960 cB. A `sustainVolEnv` value greater than
960 is interpreted as 960 (section 7.1), both as the start of the segment and in this sum.

As with the decay, shorter distances take proportionally less time, and `keynumToVolEnvDecay` also scales this time. A
release during the segment begins at the current level.

##### 85 sustain2VolEnv

This is the end of the second decay segment, in centibels relative to `sustainVolEnv`. A negative value indicates an
increase in level. The default value of 0 indicates that there is no second segment.

##### 86 gain

This is the gain, in centibels, which is added to the level of the voice. A positive value indicates an increase in
level. The total attenuation of the voice is:

```
clamp(initialAttenuation + its modulators, 0, 1440) - clamp(gain + its modulators, -1440, 1440)
```

The result is not limited at 0. Thus a voice can be played above unity. Because `gain` and `initialAttenuation` are
expressed in the same unit, a `gain` of 100 cancels an `initialAttenuation` of 100.

##### 87 delayVoice

This is the time, in absolute timecents, by which the start of the entire voice is delayed after its note-on: the
sample, all three envelopes and both LFOs. The voice is silent before that time. A synthesizer should start the voice as
close to that time as possible. The value is read once, at the note-on.

A note-off before the voice starts does not cancel the voice. The voice still starts at its time and is then released
immediately, as if the note-off arrived when the voice started. The voice participates in its exclusive class from the
note-on, and not from its delayed start. If a voice is terminated by its exclusive class before it starts, the voice
never sounds, and a minimum note length of section 8.1 does not apply to it. The default value of -32768 indicates zero
time, and thus no delay.

##### 88 ignoreNoteOff

A value of 1 indicates that a note-off does not release the voice and that the sustain pedal does not hold it. The voice
is played until its Volume Envelope or its sample ends, even for very short notes, except with a `sampleModes` value of
2 (section 7.1). The value is read when the note-off arrives.

All Notes Off (CC 123) still releases the voice. Another note in the same exclusive class and All Sound Off (CC 120)
terminate it (sections 7.1 and 11.5). A system reset terminates or releases it (section 11.1).

For example, a drum zone can then play its entire Volume Envelope regardless of the length of the note.

##### 89 variationEffectsSend

This is the degree, in 0.1 % units, to which the audio output of the voice is sent to the variation effects processor.
It is applied in the same manner as `reverbEffectsSend` and `chorusEffectsSend` for their processors.

Support for this generator is optional. If the synthesizer has an additional effects processor beyond reverb and chorus,
such as a delay or a user-selectable effect, this generator determines how much of the voice is sent to that processor.
A synthesizer without such a processor must ignore this generator and the modulators with this generator as their
destination.

##### 90 instrumentMSB and 91 sampleIDMSB

These are the upper 16 bits of the index of `instrument` and of `sampleID`, which allow a zone to refer to an instrument
or a sample beyond the first 65536. The index is `(instrumentMSB << 16) | instrument` in a preset zone and
`(sampleIDMSB << 16) | sampleID` in an instrument zone. All four generators are interpreted as unsigned WORDs, and the
default value of both MSB generators is 0.

`instrumentMSB` is only used in a preset zone that contains `instrument`, and `sampleIDMSB` only in an instrument zone
that contains `sampleID`. Each MSB generator must be located immediately before the generator it extends, which remains
the last generator of the zone. In any other location (a global zone, the other level, or after the generator it
extends), the MSB generator is ignored, but the zone itself is not: as in SoundFont 2, generators after `instrument` or
`sampleID` are ignored. They are discarded first. Thus `instrument` or `sampleID` is interpreted as the last generator
of the zone (SoundFont 2 sections 7.5 and 7.9). If a zone contains two MSB generators, only the one immediately before
the generator it extends is used. The MSB generators cannot be the destination of a modulator (section 7.1). A writer
writes an MSB generator only if the index is greater than 65535.

The index of `instrument` and `sampleID`, with or without the MSB generators, must refer to an instrument or a sample of
the bank, and not to its terminal record. If the index of a zone refers beyond the instruments or samples of the bank, a
reader must ignore the zone, whereas SoundFont 2 rejects the file.

#### 7.1.2 Generator Summary

| #   | Name                   | Unit                       | Min    | Min, real units  | Max   | Max, real units  | Default           |
| --- | ---------------------- | -------------------------- | ------ | ---------------- | ----- | ---------------- | ----------------- |
| 61  | `filterType` +         | type                       | 0      | lowpass          | 4     | notch            | 0 (lowpass)       |
| 62  | `maxFilterFc`          | absolute cents             | 1500   | 20 Hz            | 13500 | 20 kHz           | 13500 (none)      |
| 63  | `filterQOffset`        | cB                         | -960   | -960 (Q 0.00001) | 960   | 960 (Q 44600)    | 0                 |
| 64  | `vibLfoToFilterFc`     | cents fs                   | -12000 | -10 octaves      | 12000 | 10 octaves       | 0                 |
| 65  | `vibLfoToVolume`       | cB fs                      | -960   | -96 dB           | 960   | 96 dB            | 0                 |
| 66  | `modLfoToAmplitude`    | 0.1 % fs                   | -1000  | -100 %           | 1000  | 100 %            | 0                 |
| 67  | `vibLfoToAmplitude`    | 0.1 % fs                   | -1000  | -100 %           | 1000  | 100 %            | 0                 |
| 68  | `fadeModLFO`           | timecents                  | -32768 | 0 s              | 5000  | 18 s             | -32768 (no fade)  |
| 69  | `fadeVibLFO`           | timecents                  | -32768 | 0 s              | 5000  | 18 s             | -32768 (no fade)  |
| 70  | `modLfoWaveform` +     | waveform                   | 0      | triangle         | 3     | square           | 0 (triangle)      |
| 71  | `vibLfoWaveform` +     | waveform                   | 0      | triangle         | 3     | square           | 0 (triangle)      |
| 72  | `modLfoStartPhase` @   | degrees                    | 0      | 0 degrees        | 360   | 360 degrees      | 0                 |
| 73  | `vibLfoStartPhase` @   | degrees                    | 0      | 0 degrees        | 360   | 360 degrees      | 0                 |
| 74  | `modEnv2ToPitch`       | cents fs                   | -12000 | -10 octaves      | 12000 | 10 octaves       | 0                 |
| 75  | `modEnv2ToFilterFc`    | cents fs                   | -12000 | -10 octaves      | 12000 | 10 octaves       | 0                 |
| 76  | `delayModEnv2`         | timecents                  | -32768 | 0 s              | 5000  | 18 s             | -32768 (no delay) |
| 77  | `attackModEnv2`        | timecents                  | -32768 | 0 s              | 8000  | 101.6 s          | -32768 (instant)  |
| 78  | `holdModEnv2`          | timecents                  | -32768 | 0 s              | 5000  | 18 s             | -32768 (no hold)  |
| 79  | `decayModEnv2`         | timecents                  | -12000 | 1 ms             | 8000  | 101.6 s          | -12000 (1 ms)     |
| 80  | `sustainModEnv2`       | 0.1 % decrease             | 0      | 100 %            | 1000  | 0 %              | 0 (100 %)         |
| 81  | `releaseModEnv2`       | timecents                  | -12000 | 1 ms             | 8000  | 101.6 s          | -12000 (1 ms)     |
| 82  | `keyNumToModEnv2Hold`  | timecents per key          | -1200  | doubles per key  | 1200  | halves per key   | 0                 |
| 83  | `keyNumToModEnv2Decay` | timecents per key          | -1200  | doubles per key  | 1200  | halves per key   | 0                 |
| 84  | `decay2VolEnv`         | timecents                  | -12000 | 1 ms             | 8000  | 101.6 s          | -12000 (1 ms)     |
| 85  | `sustain2VolEnv`       | cB relative to the sustain | -1440  | -960 (96 dB up)  | 1440  | 960 (96 dB down) | 0 (none)          |
| 86  | `gain`                 | cB                         | -1440  | -144 dB          | 1440  | 144 dB           | 0                 |
| 87  | `delayVoice` @         | timecents                  | -32768 | 0 s              | 5000  | 18 s             | -32768 (no delay) |
| 88  | `ignoreNoteOff` +      | switch                     | 0      | off              | 1     | on               | 0 (off)           |
| 89  | `variationEffectsSend` | 0.1 %                      | 0      | 0 %              | 1000  | 100 %            | 0                 |
| 90  | `instrumentMSB` *      | index, upper 16 bits       | 0      | 0                | 65535 | 65535            | 0                 |
| 91  | `sampleIDMSB` +        | index, upper 16 bits       | 0      | 0                | 65535 | 65535            | 0                 |

- "+" indicates a generator that is only valid at the instrument level, and "*" indicates a generator that is only valid
  at the preset level.
- "@" indicates a generator that is read once, when the voice starts, and does not follow its modulators after that. The
  envelope generators may also be read once (section 8.1.6).

The per-key directions of 82 and 83 apply to rising keys: SoundFont 2 adds `value * (60 - key)` timecents, and thus a
value of 1200 halves the time for each key upward.

"fs" indicates full scale, as in SoundFont 2: the excursion when the LFO or the envelope is at its full output. The
"real units" columns contain the same limits in converted form. For example, 1500 absolute cents is 20 Hz. If a later
limit makes the range smaller, these columns contain the limit that takes effect. The Q values of `filterQOffset` apply
to the offset alone, with no `initialFilterQ` (section 7.1.1).

### 7.2 Modulator Source Enumerators

This section extends SoundFont 2 section 8.2.

The value of a source is a 7-bit value from 0 to 127 or a 14-bit value from 0 to 16383:

- The Note-On Velocity, the Note-On Key Number, the Poly Pressure, the Channel Pressure and every MIDI controller are
  7-bit values. A MIDI controller source is the value of that controller alone, and is not combined with the value of
  another controller.
- The Pitch Wheel is a 14-bit value.
- The Pitch Wheel Sensitivity is the 14-bit value `semitones * 128` rounded down, at most 16383.
- The Modulation Depth Range is the 14-bit value `min(16383, 8 * v)`, where `v` is the 14-bit value of RPN 5 (section
  11.4). Thus it is 8192 at 8 semitones, and the default range of 50 cents (`v` = 64) is 512, or 1/32.

The Modulation Depth Range is a new general controller source with the index 17, next to the Pitch Wheel Sensitivity
with the index 16. A synthesizer that plays SFe files must support this source. Otherwise, the modulation wheel has no
vibrato.

The built-in source types map the value of a source to their output as specified by SoundFont 2 sections 8.2 and 9.5.3.
Thus the highest value of a source is not mapped to exactly 1. For the unipolar polarity, the types are defined as
follows, where `v` is a 7-bit value and `w` is a 14-bit value:

- **Linear** outputs `v / 128` or `w / 16384`. If the direction is negative, Linear outputs `(127 - v) / 128` or
  `(16383 - w) / 16384`. Thus the highest output is 127/128 for a 7-bit value and 16383/16384 for a 14-bit value.
- **Concave** outputs `-(5/12) * log10(1 - p)`, where the position `p` is `v / 127` or `w / 16383`. If the direction is
  negative, `p` first becomes `1 - p`. The output is limited to at most the highest output of Linear, and is equal to
  this limit when `p` is 1.
- **Convex** outputs `1 + (5/12) * log10(p)`, where `p` is defined as for Concave. The output is limited to at least 0
  and at most the highest output of Linear, and is 0 when `p` is 0.

The center of a source is 64 for a 7-bit value and 8192 for a 14-bit value. If the direction is positive, a bipolar
source of the types Linear, Concave and Convex outputs 0 at the center. SoundFont 2 specifies the other values of a
bipolar source.

The Switch type outputs its maximum if the value of the source is greater than or equal to the center, and its minimum
if the value is less than the center. Thus a 7-bit value of 64 is on. The maximum is 1, and the minimum is 0 for a
unipolar source and -1 for a bipolar source. If the direction is negative, the output is the exact opposite: the minimum
if the value is greater than or equal to the center.

With the exception of index 17, the general controllers that SoundFont 2 section 8.2.1 does not list remain reserved,
and the MIDI controllers that it defines as illegal or reserved are not valid sources (section 7.4). The general
controller 127 (Link) is reserved, and a modulator that uses it must be ignored (section 7.4).

#### 7.2.1 Custom Curves

In SFe, the source type field (bits 10 to 15 of the source enumerator) may contain the value 4, which indicates a custom
curve. The index, the CC flag, the direction and the polarity select the source as in SoundFont 2. The curve itself is
contained in the CURV sub-chunk, and is indicated by the extended record of the modulator (section 5.5.1, or section 5.3
for a default modulator).

The value of a source with a custom curve is computed as follows:

1. The source value is represented as a whole number `x` from 0 to 16384. A 7-bit value `v` is `128 * v`, and a 14-bit
   value is used unchanged. Thus a 7-bit value of 64 is 8192, the center, and a 7-bit value of 127 is 16256. The No
   Controller source is 16384.
2. If the direction is negative, `x` becomes `16384 - x`. Thus 64 remains exactly 8192, and 0 becomes 16384.
3. The curve is evaluated at `x`. Between two points, `y` is interpolated linearly. Below the first point, `y` is the
   `y` of the first point, and above the last point, `y` is the `y` of the last point. If several points have the same
   `x` (a vertical step), the last point with that `x` determines the value at that `x`.
4. A unipolar source outputs `y / 16384`, and a bipolar source outputs `(y - 8192) / 8192`.

Unlike the SoundFont 2 curves, a bipolar custom curve is not mirrored around its center. Thus a curve can be asymmetric.

A modulator must be ignored if its custom curve is invalid, or missing: a curve number greater than or equal to
`dwCurveCount`, or a file without `CURV` (section 5.4).

Two modulators with custom curves are identical (SoundFont 2 section 9.5.1) only if their curves have the same points.

### 7.3 Default Modulators

This section replaces SoundFont 2 section 8.4 for SFe files.

The INFO-list chunk of an SFe file must contain a `DMOD` sub-chunk, with the same records as `pmod` and a terminal
record. If the extended flag of a default modulator is set, as it must be for a custom curve, the extended record of the
modulator is in `XMOD` (section 5.3). The modulators of `DMOD` are the entire list of default modulators. Thus an SFe
bank never depends on the defaults of the synthesizer that plays it. An SFe file without `DMOD` is not valid, and a
reader must reject it. If `DMOD` contains only the terminal record or no bytes, the bank has no default modulators. As
in `pmod`, the last record of `DMOD` is the terminal record regardless of its contents, and a reader discards it. This
also applies to the last 16-byte record of `XMOD` and of the `pmod` and `imod` sub-chunks of `xdta`. If the size of
`DMOD` is not a multiple of 10 bytes, `DMOD` is malformed, and a reader must reject an SFe file with a malformed `DMOD`.

The modulators of `DMOD` act in the same manner as the SoundFont 2 default modulators. They apply at the instrument
level, and an identical modulator in an instrument zone supersedes them. An ignored modulator does not supersede any
other modulator. If two modulators of `DMOD` are identical, the earlier modulator is ignored, as specified by
SoundFont 2 for two identical modulators in a zone.

The list below is the SFe default modulator list. Software that creates a new SFe bank other than by a conversion
(section 9.2) must initialize `DMOD` with this list, and the author of the bank may then change it. Section 10 explains
the reasons for this list.

The transform is 0 (Linear) for all modulators of the list. The extended flag of the three modulators with a custom
curve is also set. Thus their transform enumerator is 0x8000, and their records in `XMOD` contain the indices of curves
A and B in `CURV`. "Type" indicates the source type, polarity and direction. The Pitch Wheel Sensitivity and the
Modulation Depth Range are Positive Unipolar Linear sources.

| Source                  | Source enum | Type                             | Amount source                            | Destination            | Amount |
| ----------------------- | ----------- | -------------------------------- | ---------------------------------------- | ---------------------- | ------ |
| Note-On Velocity        | 0x0502      | Negative Unipolar Concave        | -                                        | `initialAttenuation`   | 960    |
| CC 1 (modulation wheel) | 0x0081      | Positive Unipolar Linear         | Modulation Depth Range (0x0011)          | `vibLfoToPitch`        | 1600   |
| CC 7 (volume)           | 0x0587      | Negative Unipolar Concave        | -                                        | `initialAttenuation`   | 960    |
| Pitch Wheel             | 0x020E      | Positive Bipolar Linear          | Pitch Wheel Sensitivity (0x0010)         | `fineTune`             | 12700  |
| CC 10 (pan)             | 0x028A      | Positive Bipolar Linear          | -                                        | `pan`                  | 500    |
| CC 11 (expression)      | 0x058B      | Negative Unipolar Concave        | -                                        | `initialAttenuation`   | 960    |
| CC 91 (reverb)          | 0x00DB      | Positive Unipolar Linear         | -                                        | `reverbEffectsSend`    | 1000   |
| CC 93 (chorus)          | 0x00DD      | Positive Unipolar Linear         | -                                        | `chorusEffectsSend`    | 1000   |
| CC 73 (attack time)     | 0x12C9      | Positive Bipolar Custom, curve A | -                                        | `attackVolEnv`         | 9600   |
| CC 75 (decay time)      | 0x12CB      | Positive Bipolar Custom, curve B | -                                        | `decayVolEnv`          | 9600   |
| CC 72 (release time)    | 0x12C8      | Positive Bipolar Custom, curve B | -                                        | `releaseVolEnv`        | 9600   |
| CC 74 (brightness)      | 0x02CA      | Positive Bipolar Linear          | -                                        | `initialFilterFc`      | 4800   |
| CC 71 (resonance)       | 0x02C7      | Positive Bipolar Linear          | CC 71, Positive Unipolar Switch (0x0CC7) | `filterQOffset`        | 250    |
| CC 67 (soft pedal)      | 0x0CC3      | Positive Unipolar Switch         | -                                        | `initialFilterFc`      | -1200  |
| CC 94 (variation)       | 0x00DE      | Positive Unipolar Linear         | -                                        | `variationEffectsSend` | 1000   |

The CC 71 modulator acts only above 64: its amount source is off below 64, and its source is 0 at 64 (section 10.3).

Section 10 explains the reasons for the main differences from the list of SoundFont 2.

The pitch wheel modulator retains the amount 12700 of SoundFont 2, and with it a small error of SoundFont 2: a Pitch
Wheel Sensitivity of `n` semitones results in the source value `n * 128`, which is `n / 128` of the range. Thus the
pitch wheel changes the pitch by 127/128 of `n` semitones. A sensitivity of 2 results in 198.4 cents, and a sensitivity
of 12 results in 1190.6 cents.

The two custom curves are listed as `(CC value, y)` pairs. The `x` of each point is the source value of that CC value
(section 7.2.1), which is `128 * value`. Thus the `x` of the last point is 16256. Below 64, both curves shorten the time
by 150 timecents per step. Above 64, they leave the time unchanged or lengthen it, and a higher value never makes the
time shorter.

- Curve A (attack): (0, 0), (64, 8192), (69, 8192), (70, 8260), (72, 8453), (74, 8661), (77, 8988), (81, 9444),
  (87, 10149), (95, 11112), (105, 12337), (119, 14075), (127, 15074).
- Curve B (decay and release): (0, 0), (64, 8192), (65, 8263), (66, 8290), (67, 8297), (110, 8297), (111, 8309),
  (113, 8387), (114, 8434), (115, 8488), (116, 8548), (117, 8618), (118, 8697), (119, 8789), (120, 8896), (121, 9023),
  (122, 9176), (123, 9363), (124, 9601), (125, 9919), (126, 10384), (127, 11205).

### 7.4 Ignored Modulators

This section extends SoundFont 2 sections 8.2 and 8.3.

A reader must ignore a modulator to which any of the following applies. The other modulators of the list are not
affected. In an SFe file, an ignored modulator does not supersede any other modulator, including an identical modulator
(SoundFont 2 section 9.5.1) of a default or global list.

- **A linked modulator.** SoundFont 2 allows a modulator to use the output of another modulator: its source or its
  amount source is the general controller 127 (Link), or bit 15 of its destination is set. SFe 4.0 reserves these
  values. Because a later minor version may define links, a reader of version 4.0 must not implement them partially.
- **An unknown transform.** The transform types are 0 (linear) and 2 (absolute value), as in SoundFont 2. The transform
  is contained in the lower 15 bits of the transform enumerator, because bit 15 is the extended flag (section 5.5.1).
  Any other value is unknown, and a later minor version may define it (section 5.1).
- **An unknown destination.** The destination must be a generator of the version that is known to the reader (section
  7.1). The unused SoundFont 2 numbers are unknown, as are 60 (`endOper`) and the numbers greater than 91.
- **A destination that section 7.1 excludes:** `keyRange`, `velRange`, `keynum`, `velocity`, `instrument`, `sampleID`,
  `instrumentMSB`, `sampleIDMSB`, `overridingRootKey`, `exclusiveClass` or `sampleModes`, and, in a preset zone, a
  generator that is only valid at the instrument level.
- **An unknown source type** and **a custom curve** that is invalid, or missing because its number is greater than or
  equal to `dwCurveCount` or the file has no `CURV` (sections 5.4 and 7.2.1).
- **An illegal or reserved controller** as the source or the amount source. The illegal and reserved MIDI controllers
  are those of SoundFont 2 section 8.2.1: 0, 6, 32 to 63, 98 to 101 and 120 to 127. A general controller (CC flag clear)
  is reserved unless its index is 0, 2, 3, 10, 13, 14, 16 or 17.
- **A problem with the extended record** (section 5.5.1).

If two modulators of one zone, or of `DMOD`, are identical as defined in SoundFont 2 section 9.5.1 (the transform
included, and section 7.2.1 for custom curves), the earlier modulator must be ignored and the later modulator applies,
as specified by SoundFont 2 section 7.4 for a zone. The two modulators are never added together.

## 8. Parameters and Synthesis Model

This section extends SoundFont 2 section 9. Section 8.1 describes the entire SFe voice. With the exception of the timing
of "read once" in section 8.1, the sample points of section 8.1.1, the cutoff limit of section 8.1.2, the attenuation
rule of section 8.1.3, the limits against artifacts of section 8.1 and the envelope rules and permissions of section
8.1.6, it adds no rules of its own, and the generator definitions in section 7.1.1 are the normative text.

### 8.1 Synthesis Model

This section extends SoundFont 2 section 9.1.

An SFe voice has the same signal path as a SoundFont 2 voice:

```
                 +------------+    +--------+    +-----------+          +-----+
 Sample data --> | Wavetable  | -> | Filter | -> | Amplifier | ---+---> | Pan | --> Output
                 | Oscillator |    +--------+    +-----------+    |     +-----+
                 +------------+                                   +---> Reverb send
                                                                  +---> Chorus send
                                                                  +---> Variation send
```

The voice is controlled by two LFOs and three envelopes, whereas SoundFont 2 has two envelopes:

| Source                     | Pitch | Filter cutoff | Volume (cB) | Amplitude (linear) |
| -------------------------- | ----- | ------------- | ----------- | ------------------ |
| Modulation LFO             | yes   | yes           | yes         | SFe                |
| Vibrato LFO                | yes   | SFe           | SFe         | SFe                |
| Modulation Envelope        | yes   | yes           | -           | -                  |
| Second Modulation Envelope | SFe   | SFe           | -           | -                  |
| Volume Envelope            | -     | -             | yes         | -                  |

"SFe" indicates a path that is added by SFe. If every SFe generator is at its default, all of these paths are off and
the voice has the signal path of a SoundFont 2 voice. However, the voice still follows the rules of section 7.1 that
differ from SoundFont 2, such as the unit of `initialAttenuation` and the zero time.

The entire voice (the oscillator, the three envelopes and both LFOs) starts `delayVoice` after its note-on. Where this
document says that a value is read once, when the voice starts, the value is read at the note-on, even if `delayVoice`
delays the voice.

If a value from the bank or a MIDI file would cause clicks or other artifacts, a synthesizer may add limits of its own.
Examples are a minimum length of a note before a note-off or an exclusive class ends it, a minimum attack or release
time of the Volume Envelope, a lower limit below the audible range for the cutoff frequency with which the filter is
computed, and the smoothing of changes to the level, the pan or the filter. The size of such a limit is left to the
synthesizer. If the bank sets a delay, attack or hold time to zero time (-32768, section 7.1), it remains zero time.
Thus a voice whose delay and attack are zero time starts at its peak level without any smoothing.

#### 8.1.1 Wavetable Oscillator

This section extends SoundFont 2 sections 9.1.1 and 9.1.2.

The oscillator is unchanged, with the exception of the interpolation around loops (section 7.1). In an SFe file,
`sampleModes` indicates one of five ways to play the sample (section 7.1): no loop, a forward loop, a forward loop that
ends at the note-off, start on release, and the alternating loop.

The pitch is the SoundFont 2 pitch plus the excursion of the second Modulation Envelope (`modEnv2ToPitch`).

The sample points of a voice are its start, end, loop start and loop end after the address offset generators are
applied. A synthesizer must handle sample points that do not fit the sample as follows:

- Each sample point is limited to the data of the sample itself, from its first sample data point to its end. In an SFe
  file, the end of a sample is defined by its length (section 6.3). Because the end and the loop end are exclusive, as
  in SoundFont 2, they are at most the number of sample data points of the sample, counted from its first sample data
  point. The loop start is also at most this number. The start is at most the last sample data point.
- If the start is at or after the end, the voice plays no sample data in `sampleModes` 0 and 2, and in `sampleModes` 3
  after the release. In a looping mode, the rules below apply instead. Thus the loop is still played.
- If the loop end is before the loop start, the two are swapped.
- In a looping mode, a playback position at or beyond the loop end moves back by the length of the loop until it is
  within the loop. Thus the loop is played if the start is beyond the loop end. For the alternating loop, positions are
  counted along its round trip of `2 * (end - start - 1)` sample data points (section 7.1) from the loop start, and the
  part after the loop end is the way back. Thus a start just beyond the loop end is on the way back.
- While a looping mode loops, the end is not checked. The loop is played even if it lies partly before the start or
  after the end.
- After the loop of `sampleModes` 3 ends at the release, the voice plays until the end, and ends immediately if its
  position is already at or beyond the end.
- If a loop is shorter than one sample data point, the loop is not played. A voice with the `sampleModes` value 1, 3 or
  4 is then played as with the value 0.

#### 8.1.2 Filter

This section extends SoundFont 2 section 9.1.3.

The filter remains a second order resonant filter. `filterType` indicates its response, and the lowpass is the
SoundFont 2 filter. The cutoff frequency and the resonance are computed in the following order:

1. `initialFilterFc` and its modulators are summed, without a limit.
2. The excursions of both LFOs (`modLfoToFilterFc`, `vibLfoToFilterFc`) and both Modulation Envelopes
   (`modEnvToFilterFc`, `modEnv2ToFilterFc`) are added.
3. The sum is limited to the ceiling `maxFilterFc`, unless the ceiling is 13500. The sum has no lower limit, and it
   should be limited to 0.45 times the sample rate (section 7.1.1, `filterType`).
4. `q` is `initialFilterQ` plus its modulators, limited to the range from 0 to 960 cB. `filterQOffset` plus its
   modulators is separately limited to the range from -960 to 960 cB. The resonance `r` is the sum of the two, and is
   not limited further.
5. The response of the selected type is computed from the cutoff and `r`, and scaled by `10^(-q / 400)`.

#### 8.1.3 Amplifier

This section extends SoundFont 2 section 9.1.4.

The level of the voice is the product of the following factors:

- The attenuation: `initialAttenuation` (plus its modulators, limited to the range from 0 to 1440 cB) minus `gain` (plus
  its modulators, limited to the range from -1440 to 1440 cB). The difference can be negative. Thus a voice can be
  played above unity.
- The Volume Envelope.
- The LFO volume excursions in centibels (`modLfoToVolume`, `vibLfoToVolume`).
- The LFO amplitude factor (`modLfoToAmplitude`, `vibLfoToAmplitude`), which is linear, and is summed for both LFOs
  before a single limit to the range from 0 to 2.

The attenuation must follow the modulators of `initialAttenuation` and `gain` for as long as the voice sounds, in every
phase of the Volume Envelope, including the sustain and the release, with the exception of the smoothing allowed by
section 8.1.

#### 8.1.4 Effects Sends

This section extends SoundFont 2 section 9.1.5.

A voice has three sends: `reverbEffectsSend`, `chorusEffectsSend` and `variationEffectsSend`. Each send is the degree to
which the output of the voice is sent to the corresponding effects processor. The variation send is optional for the
synthesizer.

#### 8.1.5 Low Frequency Oscillators

This section extends SoundFont 2 section 9.1.6.

Both LFOs operate in the same manner. After its delay (`delayModLFO`, `delayVibLFO`), an LFO starts at its start phase
(`modLfoStartPhase`, `vibLfoStartPhase`) with its waveform (`modLfoWaveform`, `vibLfoWaveform`) and frequency. Its
output then ramps linearly from zero to full scale during its fade time (`fadeModLFO`, `fadeVibLFO`), which scales all
of its depths.

If the SFe generators are at their defaults, an LFO is the SoundFont 2 triangle with no fade.

#### 8.1.6 Envelope Generators

This section extends SoundFont 2 section 9.1.7.

The Volume Envelope has seven phases, one more than in SoundFont 2:

1. Delay (`delayVolEnv`).
2. Attack (`attackVolEnv`).
3. Hold (`holdVolEnv`).
4. Decay (`decayVolEnv`), down to the sustain level (`sustainVolEnv`).
5. Second decay (`decay2VolEnv`), a straight line in centibels from the sustain level to the end level
   (`sustainVolEnv + sustain2VolEnv`). If `sustain2VolEnv` is 0, this phase is skipped.
6. Sustain, at the end level, until the note-off.
7. Release (`releaseVolEnv`), from the current level.

The second Modulation Envelope has the six phases and the generators of the first Modulation Envelope, and operates
independently of it.

Delay, attack and hold times of -32768 indicate zero time in all three envelopes (section 7.1). If the delay and the
attack of the Volume Envelope are both zero time, the voice starts at its peak.

The attack of the Volume Envelope rises linearly in amplitude from silence to the peak, as described by SoundFont 2. The
attack of both Modulation Envelopes is convex: the envelope outputs `1 + (5/12) * log10(t)`, limited to at least 0,
where `t` is the elapsed part of the attack, from 0 to 1. The output is 0 when `t` is 0, and exactly 1 at the end of the
attack. The decay and the release of the Volume Envelope are straight lines in centibels, and the decay and the release
of the Modulation Envelopes are straight lines in their output, as in SoundFont 2.

A voice must end when its Volume Envelope reaches 960 cB of attenuation, in the release or in a sustain at that level. A
synthesizer may terminate the voice earlier, when the envelope is so low that the voice is inaudible and its level can
no longer rise: in the release, in the sustain, or in a second decay that does not rise. This rule considers the
envelope alone. Thus a voice with a large `gain` is still audible at that point and ends with a cut. If a bank raises
`gain`, it should provide its voices with a release that reaches silence on its own.

If `ignoreNoteOff` is 1, a note-off does not start the release. Thus the voice is played until its Volume Envelope or
its sample ends.

A synthesizer may read the generators of the three envelopes once: the times and the levels when the voice starts, and
the release time when the release starts. The effect of a change of one of these generators on an envelope that is
already running is not defined. Thus a bank should not rely on a modulator that changes an envelope time or a sustain
level during a note. This only applies to the envelope generators. The attenuation is not part of the Volume Envelope
(section 8.1.3) and follows its modulators in every phase.

#### 8.1.7 Modulation Interconnection Summary

This section extends SoundFont 2 section 9.1.8.

The three summing nodes of SoundFont 2 receive the following paths, including the paths marked "SFe" in the table of
section 8.1:

- **Pitch:** the Vibrato LFO, the Modulation LFO, the Modulation Envelope and the second Modulation Envelope.
- **Filter cutoff:** the Modulation LFO, the Vibrato LFO, the Modulation Envelope and the second Modulation Envelope.
  They are added to `initialFilterFc` and its modulators before the ceiling, without a limit in between (section 8.1.2).
- **Volume:** the Volume Envelope, the Modulation LFO and the Vibrato LFO, in centibels. The linear amplitude factor of
  the LFOs is applied in addition (section 8.1.3).

## 9. SoundFont 2 Interoperability

This section describes how a SoundFont 2 file is played and converted to SFe, and how an SFe bank is converted to
SoundFont 2. No other section of this document describes how files of formats other than SFe are read, written or
played. This section contains no requirement. Its rules for files of other formats and its steps are recommendations,
also where they are written in the plain present.

A synthesizer may load a SoundFont 2 file exactly as specified by SoundFont 2, may load the file in another manner, or
may reject every SoundFont 2 file. Software that does not follow this section still complies with this document if the
software meets every requirement for SFe files. An SFe file that is written by a conversion is an SFe file, and every
requirement of this document applies to that SFe file.

In this section, "no amount source" indicates that the amount source enumerator is 0x0000 (the No Controller source).
Every rounding in this section is to the nearest whole number, and a half is rounded toward positive infinity (2.5
becomes 3 and -2.5 becomes -2).

This document does not define how the samples of SoundFont 3 files are stored, read or converted, or the `ifil` version
of these files. Everything else that this section specifies for SoundFont 2 files also applies to SoundFont 3 files.

Conversion to and from formats other than SoundFont 2 and SoundFont 3 is not defined at this time.

How far a SoundFont 2 file that is written by a conversion complies with SoundFont 2 is left to the software. Such a
SoundFont 2 file should comply with every rule of SoundFont 2 that says "must" and with the description of the data in
SoundFont 2, and should contain no value or state that SoundFont 2 terms illegal, structurally unsound or structurally
defective. The rules of SoundFont 2 that say "should" about the data are not part of these recommendations, for example
the rule that banks should not be created with out of range values (SoundFont 2 section 10.5). The limits of SoundFont 2
that section 6.2 lists and the restriction of text to ASCII (section 9.1) are not part of these recommendations either.
Nor is the rule of SoundFont 2 that every loop point is within the sample data field, because the loop points retain
their distance from the start of the sample (section 9.1). The rule of SoundFont 2 that a sample rate of 0 is illegal
and the limits of SoundFont 2 on the length of the text remain part of these recommendations.

If the sample data points that are written for a bank do not fit the 32-bit chunk sizes of SoundFont 2 (`RIFF`, not
`RIFS`), or if a zone refers to an instrument or a sample beyond the first 65536, the bank cannot be written as
SoundFont 2, because SoundFont 2 defines neither 64-bit chunk sizes nor the generators `instrumentMSB` and `sampleIDMSB`
(section 7.1.1). If a bag, generator or modulator index or a `wSampleLink` is greater than 65535, the bank cannot be
written as SoundFont 2 without the `xdta-list` chunk (section 9.1).

The items of the first list of section 9.1 are termed steps, and so is each part of section 9.2 that begins with a name
in bold, up to the next such name. If a step conflicts with a requirement, or with the compliance with SoundFont 2 that
is recommended above, the requirement or the compliance takes precedence over the step.

When a file is converted, in either direction, the loop points of a sample should retain their distance from the start
of the sample, even if they do not fit the sample. Zones may correct them with address offsets, and section 8.1.1 limits
them after the offsets. A loop point before the start of the sample becomes 0, because an SFe file cannot store such a
loop point. In a SoundFont 2 file, a loop point that does not fit the sample is written even beyond the end of the smpl
sub-chunk, and is limited only by the range of its field (section 9.1).

A file can be converted in one of two ways, in both directions. This document recommends neither of them over the other,
and software may offer both.

- **Preserving conversion.** The default modulators and the send amounts of a SoundFont 2 file are retained. Thus an SFe
  synthesizer plays the converted bank as SoundFont 2 specifies, with the exception of the differences that result from
  the steps of section 9.2 and from the other rules of this document.
- **Extended conversion.** The converted bank receives the default modulators of section 7.3, or the additions of
  section 9.2 to its own list, and its send amounts are raised. Thus the controllers of SFe also act on a bank that was
  created for SoundFont 2.

Neither an SFe file nor a SoundFont 2 file indicates how it was converted. If a bank is converted in both directions,
both conversions should be of the same kind, because the send amounts can otherwise change by a factor of 5.

### 9.1 Conversion to SoundFont 2

When an SFe bank is written as SoundFont 2, the following steps are recommended. Each step belongs to both conversions,
except where the step specifies a difference between them.

- The `ifil` version should be 2.04.
- Each sample should be decoded and written as signed 16-bit sample data points, limited to their range, followed by 46
  zero valued sample data points. The number of sample data points before the zero valued sample data points should be
  the length of the sample (section 6.3). Each loop point should be written as `dwStart` plus the distance of the loop
  point from the start of the sample, even if the loop point is then beyond the end of the sample or of the smpl
  sub-chunk, and no further zero valued sample data points are written for the loop point. If this sum is greater than
  4294967295, the loop point should be 4294967295. If a sample is played as silence (sections 6.2 and 6.3), the sample
  should be written as silence, with a sample rate other than 0, and the number of its sample data points is left to the
  writer.
- A writer may write a ROM sample read from a SoundFont 2 file as a ROM sample, together with the `irom` and `iver`
  sub-chunks of that file, instead of following the item above (section 9.2).
- The text of the INFO-list chunk and the names should not be truncated within a character. Characters outside ASCII
  should be stored in a manner that is compatible with commonly used SoundFont 2 software.
- `wBank` should follow the SoundFont 2 conventions: 128 for a preset whose drum flag is set (a GM/GS drum preset),
  otherwise the bank MSB, or the bank LSB if the bank MSB is 0. Because a SoundFont 2 preset has one bank number, a part
  of the bank of a preset is lost, as described in the list at the end of this section.
- A zone that is ignored because of the required flag of a generator (section 7.1) should be discarded, and not only the
  generator. If no zone of an instrument other than the global zone is left, the instrument and every preset zone that
  refers to the instrument should also be discarded. If no zone of a preset other than the global zone is left, the
  preset should also be discarded. The required flag of every other generator should be cleared, because SoundFont 2
  does not define the flag.
- All generators with a number greater than 60 should be discarded, together with every modulator (in zones and in
  `DMOD`) whose destination is one of these generators.
- A `sampleModes` generator with the value 4 should be written with the value 1, the forward loop, which is the closest
  SoundFont 2 form. Every other value outside the range from 0 to 3 should be written as 0, because SFe interprets such
  a value as 0. SoundFont 2 interprets the two lowest bits as flags. Thus a value of 5 would indicate a loop in a
  SoundFont 2 file. The generator is not discarded, so that the zone does not inherit the value of a global zone.
- The `isng` sub-chunk should not contain "SFe 4". "EMU8000" is the SoundFont 2 default.
- Every modulator that uses a custom curve should be discarded, and the `XMOD` and `CURV` sub-chunks should not be
  written.
- Every modulator that is ignored (section 7.4), in the zones and in `DMOD`, should be discarded, so that it does not
  become an active modulator of the SoundFont 2 file. A writer may preserve the earlier of two identical modulators,
  because SoundFont 2 also ignores it.
- The extended flag (section 5.5.1) should be clear in every modulator. Thus the transform enumerator contains the
  transform only.
- If a name is longer than 20 bytes as it is stored in the SoundFont 2 file, or a bag, generator or modulator index or a
  `wSampleLink` is greater than 65535, the `xdta-list` chunk should be written as specified by the [SoundFont 2 extended
  limits proposal](https://github.com/spessasus/soundfont-proposals/blob/main/extended_limits.md). If the `xdta-list`
  chunk is not written, such names should be truncated to at most 20 bytes.
- The value of every `initialAttenuation` generator, at the preset level and at the instrument level, should be divided
  by 0.4 and rounded to the nearest whole number. The value is thus 2.5 times as large, because SoundFont 2 files
  contain the attenuation of the EMU8000. The result is limited to the range of the SHORT, from -32768 to 32767. The
  amounts of the modulators with `initialAttenuation` as their destination are not changed.
- If a modulator has CC 1 as its source, the Modulation Depth Range (0x0011, Positive Unipolar Linear) as its amount
  source and `modLfoToPitch` or `vibLfoToPitch` as its destination, it should be written without an amount source and
  with its amount divided by 32, rounded and limited to the range from -1023 to 1023. CC 1 as its source indicates the
  controller CC 1 with any SoundFont 2 curve type, polarity and direction, and the modulator may have any transform.
  Every other modulator that uses the Modulation Depth Range, as its source or as its amount source (in any other form),
  should be discarded. A writer that does not convert the modulator above should also discard it.
- In the extended conversion, a reverb or chorus send modulator of the default form should be written with a fifth of
  its amount, rounded to the nearest whole number. In the preserving conversion, the amount is not changed. The default
  form is CC 91 (0x00DB) with `reverbEffectsSend` or CC 93 (0x00DD) with `chorusEffectsSend`, Positive Unipolar Linear,
  no amount source and the Linear transform (0). No amount source indicates that the amount source enumerator is 0x0000
  (the No Controller source). A crossed pair, such as CC 91 with `chorusEffectsSend`, is not of the default form. In the
  extended conversion, a SoundFont 2 file contains 200 where the SFe file contains a full send of 1000. The rule for
  send modulators applies to `DMOD` and to every zone.
- The default modulators of the bank, after the steps above, should be written to a `DMOD` sub-chunk in the INFO-list
  chunk of the `sfbk` file, with the record layout of `pmod` and a terminal record. If the list of the bank, before the
  steps above, is equal to the list that the same conversion gives to a file without `DMOD` (section 9.2), a writer may
  omit the sub-chunk. Two lists are equal if they contain identical modulators (SoundFont 2 section 9.5.1, and section
  7.2.1 for custom curves) in any order, each modulator the same number of times, with the same amounts. Because the
  default modulators of a file without `DMOD` depend on how the file is read, for example on whether the reader applies
  the Note-On Velocity to `initialFilterFc` modulator, a writer that requires the same default modulators in every case
  writes `DMOD` even in this case.

Some values are written unchanged and are played differently by a SoundFont 2 synthesizer, for example:

- A `fineTune` value less than -99 or greater than 99 and an `exclusiveClass` value greater than 127 are outside the
  SoundFont 2 ranges.
- A `sampleModes` value of 2 is played as no loop.
- A sample that does not comply with a SoundFont 2 limit of section 6.2, such as a very short loop, may click or not be
  played.
- A time of -32768 is played as 1 ms by a SoundFont 2 synthesizer that interprets it as -12000.
- An attenuation greater than 1440 after the division is outside the SoundFont 2 range.
- The decay and release times of the Volume Envelope refer to 960 cB, whereas SoundFont 2 specifies 100 dB, and a
  `sustainVolEnv` value greater than 960 is interpreted as 960 (section 7.1).
- The resonance peak of the lowpass filter is about 3 dB below the literal wording of SoundFont 2 (section 7.1.1).
- Two modulators of one list that differ in their transform (with any amounts) both apply in SFe. SoundFont 2 section
  7.4 compares only the source, destination and amount source enumerators. Thus a SoundFont 2 synthesizer applies only
  the later modulator.

If a SoundFont 2 file is read and written again, as recommended by sections 9.1 and 9.2, it changes as follows, among
other things:

- Each attenuation value may change by one unit, once.
- A `sampleModes` value of 4 becomes 1, and any other value outside the range from 0 to 3 becomes 0.
- In the extended conversion, the amount of a send modulator of the default form becomes 200 if it is greater than 200
  in the file, and -6554 if it is less than -6554 in the file.
- 24-bit samples become 16-bit.
- The creation date and text outside ASCII may change.
- A `wBank` value greater than 128 becomes the value that section 9.1 specifies for the bank that section 9.2 reads from
  it.

If an SFe bank is written as SoundFont 2 and read again with the same conversion, it changes as follows, among other
things:

- The bank of a preset becomes its `wBank` value, decoded according to the layout of section 6.1. A preset with a bank
  MSB other than 0 loses its bank LSB. A preset with only a bank LSB receives that value as its bank MSB, and a bank LSB
  of 0. A GM/GS drum preset retains its drum flag, and receives a bank MSB of 0 and a bank LSB of 0. Presets that then
  have the same program and `wBank` value can no longer be distinguished (section 11.2.1).
- The attenuation is preserved exactly, from -13107 to 13107 (the file contains a 16-bit value).
- An alternating loop (`sampleModes` 4) becomes a forward loop.
- The samples become 16-bit, and long text in the INFO-list chunk is truncated. Text outside ASCII may change.
- In the extended conversion, the amount of a send modulator of the default form becomes a multiple of 5 and is limited
  to 1000. For example, 503 becomes 505. An amount of -32768 remains unchanged.
- The amount of a converted modulation wheel vibrato modulator becomes a multiple of 32, limited to the range from
  -32736 to 32736.
- A modulation wheel vibrato modulator with no amount source and with an amount from -1023 to 1023 receives the
  Modulation Depth Range and 32 times the amount. Thus it follows RPN 5 afterwards.
- Everything that is discarded by this section is lost, except if `DMOD` was omitted, and with the exception of the
  modulators that the extended conversion may add again: the envelope time and variation send modulators of section 7.3,
  and the CC 71 modulators with the amount 0 of the resonance step. If the default modulators of a bank are equal to the
  list of section 7.3, the extended conversion may write the bank without `DMOD`. Reading the file with the same
  conversion then restores the entire list, including the modulators that SoundFont 2 cannot store.

### 9.2 Conversion from SoundFont 2

Software that converts a SoundFont 2 file to an SFe file, or reads a SoundFont 2 file into an SFe bank in order to edit
it, should apply the steps of one of the two conversions. Section 9.3 specifies which of these steps are applied when a
SoundFont 2 file is played. The reasons for the steps are given in section 10.

The `xdta-list` chunk of a SoundFont 2 file is read as specified by the SoundFont 2 extended limits proposal (section
9.1). If a SoundFont 2 file contains more than one `xdta-list` chunk, or its `xdta-list` chunk would be structurally
unsound in an SFe file (section 5.5), every `xdta-list` chunk of the file is ignored. In the data of a SoundFont 2 file,
the generators 61 to 91 and the `XMOD` and `CURV` sub-chunks are ignored, the source type 4 is unknown, the general
controller 17 is reserved, and bit 15 of a transform enumerator is part of the transform. Thus a modulator of the file
is ignored (section 7.4) if its destination is one of these generators, if bit 15 of its transform enumerator is set, or
if its source or its amount source has the source type 4 or is the general controller 17. The required flag (section
7.1) does not exist in a SoundFont 2 file. Thus a generator whose bit 15 is set is ignored as any other unknown
generator, and its zone is not. A converted file does not contain the generators and modulators that are ignored for
these reasons. These rules do not apply to the modulators that the steps of this section add, supply or change. Thus a
vibrato modulator that receives the Modulation Depth Range in the modulation depth step is kept.

The `wBank` value of each preset is decoded according to the layout of section 6.1, so that the preset has the four
values of section 11.2.1. A SoundFont 2 `wBank` value from 0 to 128 indicates the same bank in this layout. The
SoundFont 2 rule that a preset with a `wBank` value greater than 128 cannot be played does not apply.

The sample header of a ROM sample refers to the ROM of a sound card and not to the smpl sub-chunk, even if its addresses
are within the smpl sub-chunk. If the software does not have the sample data of the ROM, the sample should be played as
silence, as specified by SoundFont 2 sections 5.4 and 5.5. A converted file should contain an ordinary sample in place
of the ROM sample, with the same name, the same distance of the loop points from the start of the sample and the same
zones. The ordinary sample contains the sample data of the ROM if the software has it, and zero valued sample data
points otherwise. Its length is `dwEnd` minus `dwStart`, or 0 if `dwEnd` is not greater than `dwStart`.

The additional modulator of the resonance step, the additions to the default modulators and the multiplication in the
effects sends step belong only to the extended conversion. Everything else in this section belongs to both conversions,
except where a step specifies a difference between them.

The steps are applied to the modulators and generators of the file (the zones and `DMOD`) in the following order:
initial attenuation, effects sends, modulation depth, the additions to the default modulators, and resonance. No step
applies to the lists that a file without a `DMOD` sub-chunk receives.

**Initial attenuation.** The value of every `initialAttenuation` generator, at the preset level and at the instrument
level, should be multiplied by 0.4 and rounded to the nearest whole number, because an SFe file contains true centibels
and a SoundFont 2 file contains the attenuation of the EMU8000. The amounts of the modulators with `initialAttenuation`
as their destination are not changed. Each generator is rounded separately, before the preset value and the instrument
value are added. Thus the sum can differ by a centibel from 0.4 times the sum of the file values.

**Effects sends.** In the extended conversion, the amount of a reverb or chorus send modulator of the default form (see
section 9.1), in the default modulators and in every zone, should be multiplied by 5. If the result is greater than
1000, it becomes 1000. If the result is less than -32768, it becomes -32768, so that the amount remains within the range
of the SHORT. Therefore, after this step, a converted bank has 1000 as its full send, as does any SFe bank, and contains
no send modulator of the default form with an amount greater than 1000. In the preserving conversion, the amounts remain
unchanged. Thus a default amount of 200 is a send of 20 %, as specified by SoundFont 2. If a synthesizer applies higher
sends to SoundFont 2 files, that synthesizer plays the converted bank with lower sends than the SoundFont 2 file.

**Modulation depth.** SoundFont 2 has no Modulation Depth Range source. If a modulator has CC 1 as its source, no amount
source, `modLfoToPitch` or `vibLfoToPitch` as its destination and an amount from -1023 to 1023, it should receive the
Modulation Depth Range (0x0011, Positive Unipolar Linear) as its amount source, and its amount should be multiplied
by 32. CC 1 as its source indicates the controller CC 1 with any SoundFont 2 curve type, polarity and direction, and the
modulator may have any transform. This applies to the default modulators and to every zone. Any other modulator remains
unchanged and does not follow RPN 5. A CC 1 vibrato modulator in a zone with an amount less than -1023 or greater than
1023 is such a modulator. Thus it is no longer identical to the default vibrato modulator after the conversion, and it
is added to the default vibrato modulator, which it replaced in the SoundFont 2 file.

**Default modulators.** The default modulators of a converted bank depend on the file:

- If a file contains more than one `DMOD` sub-chunk, or the size of its `DMOD` sub-chunk is not a multiple of 10 bytes,
  the `DMOD` sub-chunk is considered missing. Thus the file is interpreted as a file without a `DMOD` sub-chunk in every
  step of this section.
- A file with a `DMOD` sub-chunk retains its list, converted by the steps above. In the extended conversion, it also
  receives the additions below. If `DMOD` contains only the terminal record or no bytes, it is empty: it indicates no
  default modulators, and nothing is added to it. If `DMOD` contains modulators that are all ignored (section 7.4), it
  is not empty, and receives the additions in the extended conversion.
- In the extended conversion, a file without a `DMOD` sub-chunk receives the list of section 7.3, unchanged.
- In the preserving conversion, a file without a `DMOD` sub-chunk receives the default modulators of SoundFont 2 section
  8.4 in the form of the table below.

| Source           | Source enum | Amount source                    | Destination          | Amount |
| ---------------- | ----------- | -------------------------------- | -------------------- | ------ |
| Note-On Velocity | 0x0502      | -                                | `initialAttenuation` | 960    |
| CC 1             | 0x0081      | Modulation Depth Range (0x0011)  | `vibLfoToPitch`      | 1600   |
| Channel Pressure | 0x000D      | -                                | `vibLfoToPitch`      | 50     |
| CC 7             | 0x0587      | -                                | `initialAttenuation` | 960    |
| Pitch Wheel      | 0x020E      | Pitch Wheel Sensitivity (0x0010) | `fineTune`           | 12700  |
| CC 10            | 0x028A      | -                                | `pan`                | 500    |
| CC 11            | 0x058B      | -                                | `initialAttenuation` | 960    |
| CC 91            | 0x00DB      | -                                | `reverbEffectsSend`  | 200    |
| CC 93            | 0x00DD      | -                                | `chorusEffectsSend`  | 200    |

The transform of each of these modulators is 0 (Linear). The CC 1 modulator already has the form that results from the
modulation depth step. The pan amount of 500 is the amount of SoundFont 2, which specifies the entire width of the range
as 1000 tenths of a percent. The Note-On Velocity to `initialFilterFc` modulator of SoundFont 2 section 8.4.2 is not in
the table, because most synthesizers do not apply it (section 10.5). If the software that converts the file applies this
modulator when it plays a SoundFont 2 file, the software should add it to the list in the form that the software
applies.

The additions of the extended conversion are defined as follows. A modulator that is ignored (section 7.4) is not
considered in the conditions of the additions below.

- The three envelope time modulators (CC 73, CC 75 and CC 72) of section 7.3 should be added, unless the list contains a
  modulator with CC 72, CC 73 or CC 75 as its source or amount source.
- The CC 94 to `variationEffectsSend` modulator should be added, unless the list contains a modulator with CC 94 as its
  source or amount source.

**Resonance.** The modulators of the file with `initialFilterQ` as their destination remain unchanged, and no modulator
to `gain` is added for them. In the extended conversion of a file without a `DMOD` sub-chunk, every instrument zone,
including the global zone, that contains a modulator with CC 71 as its source (with any SoundFont 2 curve type, polarity
and direction, any amount source and any transform) and `initialFilterQ` as its destination should receive one
additional modulator: CC 71 Positive Bipolar Linear (0x02C7), the amount source CC 71 Positive Unipolar Switch (0x0CC7),
the destination `filterQOffset`, the Linear transform (0) and the amount 0. The additional modulator is identical, as
defined in SoundFont 2 section 9.5.1, to the CC 71 modulator of section 7.3 and replaces it. Thus such a zone receives
only the resonance of the file. A modulator that is ignored (section 7.4) is not considered. A preset zone receives no
additional modulator. Thus a CC 71 modulator of a preset zone is added to the CC 71 modulator of section 7.3 (section
10.3).

**Text.** Each text of the INFO-list chunk and each name of a SoundFont 2 file should be read as UTF-8 if it is valid
UTF-8, and as Latin-1 otherwise. The two halves of a name that continues in `xdta` are joined first. If a name is longer
than 40 bytes in UTF-8, it is truncated as specified by section 5.6. This is only possible for a name that continues in
`xdta`, because a Latin-1 character has at most two bytes in UTF-8. Section 5.6 specifies the forms of the creation date
in an SFe file.

**Curves.** If the default modulators of the converted file use the curves A and B of section 7.3, these curves should
be stored in `CURV` (sections 5.3, 5.4 and 5.5.1).

**Samples.** The sample data points of each sample that is not a ROM sample should be stored from `dwStart` up to but
not including `dwEnd`, without the 46 zero valued sample data points that follow the sample. If `dwEnd` is not greater
than `dwStart`, the sample has no sample data points, and its length is 0. Otherwise, the length of the sample is
`dwEnd` minus `dwStart`, and sample data points beyond the end of the smpl sub-chunk are stored as 0. A 16-bit WAV file
is a suitable container, as is a 16-bit FLAC stream if the sample has sample data points (section 6.3). The software may
read the `sm24` sub-chunk of the SoundFont 2 file, in which case each sample is 24-bit, and a 24-bit WAV file or FLAC
stream is a suitable container. Section 6.2 specifies how a sample with a sample rate of 0 is played in the converted
file.

### 9.3 Playing SoundFont 2 Files

A synthesizer that plays SFe files and also loads SoundFont 2 files should load them in one of the two modes below. It
may offer both modes, and this document recommends neither of them over the other.

- **SoundFont 2 compatibility mode.** The file is loaded as a SoundFont 2 file, in the same manner as the synthesizer
  loads such files without this document, and no step of section 9.2 is applied. Its default modulators are the default
  modulators of SoundFont 2 section 8.4. A synthesizer that supports the `DMOD` sub-chunk uses the modulators of that
  sub-chunk in their place, as they are written. This document defines nothing else about this mode: the unit of
  `initialAttenuation` and the amounts of the default modulators remain as they are in the synthesizer, and no other
  rule of this document applies to the file. This includes section 11: the MIDI behavior for a file in this mode is the
  MIDI behavior of the synthesizer for SoundFont 2 files. Thus a SoundFont 2 file is played as it has always been played
  by that synthesizer.
- **Extended compatibility mode.** The file is read as described in section 9.2, and every step of the extended
  conversion is applied to the file, with the exception of the steps Curves and Samples. The modulators that the steps
  take from section 7.3 use its curves A and B, as if the file contained these curves and the extended records of these
  modulators. The result is played as an SFe bank. Thus every rule of this document about how a bank is played applies
  to the result, including the rules that are stated for SFe files, for example in sections 7.1 and 7.4, and section 11.
  For example, the default pitch wheel modulator of section 7.3 requires the wide range of `fineTune`. If a SoundFont 2
  file is to be played exactly as before, a synthesizer uses the SoundFont 2 compatibility mode.

If a synthesizer can only play a SoundFont 2 file as an SFe bank, it may use the preserving conversion in place of the
SoundFont 2 compatibility mode. The file is then read as described in section 9.2, and every step of the preserving
conversion is applied to the file, with the exception of the steps Curves and Samples. The result is played as an SFe
bank, as in the extended compatibility mode.

If a synthesizer plays a SoundFont 2 file as an SFe bank, in the extended compatibility mode or with the preserving
conversion, each sample that is not a ROM sample is played from the sample data of the file. The sample starts at
`dwStart`, and its length is `dwEnd` minus `dwStart`, or 0 if `dwEnd` is not greater than `dwStart`. Sample data points
beyond the end of the smpl sub-chunk are interpreted as 0. The loop points are counted from `dwStart`. Unlike in a
conversion (section 9), a loop point before `dwStart` remains before the start of the sample, and section 8.1.1 limits
the loop point after the address offsets. The synthesizer may read the `sm24` sub-chunk. The other rules of sections 6.2
and 6.3 about playing a sample apply, but not their definitions of the fields of the sample header, including the rules
for a sample rate of 0, for a length less than 2, for the limits of SoundFont 2 and for the sample links.

The two modes only apply to SoundFont 2 files. An SFe file is always loaded as defined by the other sections of this
document, and no step of section 9.2 applies to the SFe file. Thus its send amounts are never multiplied.

## 10. Design Rationale

This section is informative. It explains the reasons for the default modulators of section 7.3, the conversion steps of
section 9, some rules of the synthesis model and parts of the file format.

### 10.1 Default Modulators in Every File

A SoundFont 2 bank relies on the default modulators of the synthesizer, and these differ between synthesizers. Because
an SFe file contains its entire list in `DMOD`, it sounds the same everywhere, and a bank can change or remove any
default modulator without the synthesizer adding it again.

### 10.2 Effects Send Amounts

The SoundFont 2 defaults send 20 % to the reverb and the chorus at the highest controller value. In practice,
synthesizers apply a much higher send, and existing banks are balanced by ear accordingly. Therefore, SFe stores the
real amount, with a default of 1000 (127/128 of a full send at the controller value 127).

The effects sends step of the extended conversion (section 9.2) multiplies the SoundFont 2 amounts by 5 and limits them
to 1000. Because the amounts of a file were balanced against a default of 200, they are raised together with the
default. The reasons for the limit of 1000 are as follows:

- If a bank lowers the send slightly from 200, for example to 150, it would be almost dry compared to a default of 1000.
  After the conversion, the amount becomes 750, which is still lower than the default and still audible.
- If a bank already assumes a full send of 1000, it is never played louder than that. An amount of 800 in such a bank
  becomes 1000, the same as the default, and no more.
- An amount of 0 remains 0. Thus a bank can still turn the sends off.

The limit of 1000 cannot be reversed. Thus a bank of the extended conversion that is written as SoundFont 2 again
contains 200 where the file contained more. This is accepted, because SoundFont 2 is a conversion target for an SFe
bank, and the written file sounds the same as the bank.

### 10.3 Resonance

The SoundFont 2 filter lowers its level by half of `initialFilterQ` (`q / 20` dB), so that a resonant peak does not
clip. A controller that changes the resonance during a song should not change the level of the part. Therefore, the
default CC 71 modulator has `filterQOffset` as its destination, which changes the resonance without changing the level,
and needs no additional modulator to `gain`.

The default CC 71 modulator only acts above 64. Below 64, a resonance controller of a GS or XG device removes the
resonance of a patch, down to about a flat response, and does not affect a patch without resonance. A single modulator
cannot follow the resonance of each patch in this manner: a bipolar modulator would lower a patch without resonance
below the Butterworth response and audibly darken it, and many MIDI files for these devices set the resonance slightly
below 64 at their beginning. Therefore, the default modulator does not respond to the values below 64, and a bank that
requires these values to lower its resonance provides a CC 71 modulator of its own.

A SoundFont 2 file retains its own modulators when it is converted. A CC 71 to `initialFilterQ` modulator of a zone
lowers the level together with the resonance, as in a SoundFont 2 synthesizer. Because the destination of this modulator
differs from the destination of the default CC 71 modulator, it would be added to the default modulator in the extended
conversion, and the zone would receive about twice the resonance range that the file specifies. The resonance step of
the extended conversion (section 9.2) turns the default modulator off with an amount of 0 in every instrument zone that
has its own modulator, and a global zone covers its local zones. A modulator only in a preset zone is still added to the
default modulator, because a preset zone can only add to the instrument. The `DMOD` of a SoundFont 2 file receives no CC
71 modulator. Thus the file is played as in other synthesizers that read `DMOD`.

### 10.4 Envelope Time Controllers

CC 73, CC 75 and CC 72 shorten the attack, decay and release below 64 and lengthen them above 64, by different amounts
on each side. A SoundFont 2 curve cannot describe this response, which required several modulators and special handling
in the synthesizer. A custom curve on a bipolar source describes it with one modulator for each controller, which a bank
can read, change or replace in the same manner as any other modulator.

The two curves are a compromise between the responses of General MIDI hardware. A bank that requires another response
provides its own curves in `CURV` and its own modulators in `DMOD`.

Because SoundFont 2 cannot store these modulators, the extended conversion (section 9.2) provides them for a converted
file. If a file contains a CC 72, CC 73 or CC 75 modulator of its own, the file defines its own response and retains it.
This also applies to CC 94 and the variation send.

### 10.5 Velocity to Filter Cutoff

The Note-On Velocity to `initialFilterFc` default modulator of SoundFont 2 is omitted. Most SoundFont 2 synthesizers do
not apply this modulator, and banks are designed accordingly. If this modulator is applied, quiet notes sound muffled.

### 10.6 Brightness

CC 74 changes the cutoff frequency by about 4800 cents in each direction, which is four octaves down at 0 and almost
four octaves up at 127. This is 75 cents per step, which is close to General MIDI hardware: a Yamaha XG engine changes
the cutoff by about 75 cents per step, and a Roland GS engine by about 100 cents per step, less near the top of its
range. Twice that range would close the filter far too early in a file that sweeps CC 74.

### 10.7 Modulation Depth Range

GM2 defines RPN 5 as the depth of the modulation wheel vibrato. A synthesizer that scales the vibrato by itself has to
guess which modulators of a bank are the vibrato. As a source, the range is part of the bank: the default modulator
follows RPN 5, and a bank can use the range for another purpose or ignore it.

The source reaches its highest value at 16 semitones, and not at the 128 semitones that RPN 5 can express. Thus the
amount that corresponds to 50 cents is 1600, a converted SoundFont 2 amount is multiplied by 32, and amounts up to 1023
fit a SHORT. GM2 recommends a range of at most 6 semitones.

### 10.8 Channel Pressure

The Channel Pressure to `vibLfoToPitch` default modulator of SoundFont 2 is omitted. The GM, GS and XG sound modules do
not respond to the channel pressure with vibrato unless a file configures this response. Thus with this modulator, music
created for these sound modules is played with a vibrato it never had. A bank that requires the vibrato adds the
modulator to its `DMOD`.

### 10.9 Filter Cutoff Range

SoundFont 2 specifies that out-of-range values are replaced by the nearest realizable value (SoundFont 2 section 10.5),
but it does not specify at which point. If `initialFilterFc` and its modulators were limited before the envelopes and
the LFOs, a part of a downward modulator would be lost whenever the rest of the sum is greater than 13500. For example,
a velocity curve that opens the filter beyond 13500 would cancel a CC 74 modulator that should close it, and the
Modulation Envelope would then start from 13500 rather than from the real sum. Limiting only the final cutoff frequency
preserves every path of the sum. Because a cutoff above 20 kHz is not realizable in either case, it is limited once, at
the end.

### 10.10 Sample Containers

SoundFont 2 stores all samples in one block of 16-bit data, with the lower 8 bits of 24-bit samples in another chunk.
Compressed samples require addresses and loop points of another kind. With a container for every sample, there is one
set of rules, each sample has its own format, and a WAV file provides 8-bit and floating point samples without a new
definition.

A FLAC stream is smaller than a WAV file and contains the same sample data points, whereas Ogg Vorbis changes them. FLAC
is defined in version 4.0, because a reader that does not decode a container plays the sample as silence. Thus a type of
container that is added in a later version cannot be heard in earlier readers, whereas an unknown generator or modulator
is only ignored. A WAV file is still necessary for floating point samples, and can be written without an encoder.

Because the sample rate of the container is ignored, an editor can retune a sample without changing its container. This
also allows for formats that only support one sample rate.

A reader may pass a container to a general audio decoder without knowing the format of the container. Such a decoder
also decodes containers and formats that this document does not define (section 6.3). The decoders of such formats do
not all return the same sample data points. For example, MP3 decoders do not all remove the same delay at the beginning
of the sample, which shifts the sample against its loop points. This is the reason why section 6.3 does not define these
sample data points, and the reason for its rules on the containers that a writer stores. The same applies to a damaged
FLAC or Ogg Vorbis stream, which some decoders reject and others decode in part.

Because the length of each sample is contained in `xdta`, software knows the length before the sample is decoded and
without knowing the format of the container. In addition, decoders do not all end a stream at the same sample data
point, and the stored length gives every reader the same end.

### 10.11 Form Type

The earlier drafts used the form type `sfen`, which is also used by other formats. Thus a reader could not distinguish
the files by their first bytes. `SFe4` indicates the format and its major version.

### 10.12 Zones with an Invalid Index

If the index of `instrument` or `sampleID` in a zone refers beyond the instruments or samples of the bank, only this
zone cannot be played. Because every other zone remains usable, the zone is ignored, as SoundFont 2 already specifies
for a zone, other than the first zone, that does not end in one of these generators. If the file were rejected, one
invalid zone would make the entire bank unusable.

### 10.13 The Required Flag of Generators

If a generator is unknown to a SoundFont 2 reader, the reader ignores the generator and plays the zone without it. This
is suitable for a generator that only changes the sound of a zone, but not for a generator that specifies when a zone is
played, such as a generator for a round robin or a key switch. A reader that ignored only this generator would play all
alternatives at once. If the required flag of the generator is set, a reader of an SFe file plays none of these zones.
Thus no generator numbers have to be reserved in version 4.0.

The required flag is not a part of the number, so that the creator of a bank can choose for each zone what an older
reader does with the zone. For example, the flag is clear in the zone of the first sample of a round robin and set in
all other zones. An older reader then plays the first sample each time. In the global zone, the required flag affects
every zone. Thus an older reader plays one of the zones only if the global zone contains no such generator with the
flag.

## 11. MIDI Behavior

Because a bank author has to know the effect of a MIDI file on a bank, this section defines the part of the MIDI
behavior that determines this effect. This section has a recommended part and a required part.

The recommended part consists of the following:

- the messages that set the mode (section 11.1)
- rule 3 of section 11.2.3, which selects another preset if there is no exact match
- the non-registered parameters that set a controller (section 11.4)
- the System Exclusive messages of section 11.6

A synthesizer that plays an SFe file should support the recommended part. If the synthesizer supports a message of the
recommended part, it must process the message exactly as specified, and in every mode, with the exception of the
non-registered parameters in GM mode (section 11.4). All other rules of this section are the required part, which a
synthesizer that plays an SFe file must follow, except where a rule says "should" or "may". A synthesizer that supports
no message that sets the mode remains in GS, the initial mode, and the rules for the other modes do not apply to it.

Everything that neither this section nor SoundFont 2 specifies is not defined (section 2.1): portamento, mono mode, the
channel and master tuning and the tuning messages, velocity sensitivity, the effects and their parameters, the GS and XG
controller routing, random panning and the master parameters (section 11.6.1).

A synthesizer may support MIDI features that are not defined, such as these. Such a feature may be enabled only by
messages, values or settings that are not defined, or by the part of a defined message that is not defined (the mono
mode of CC 126, for example). A defined message must still do everything that is required of it. If a MIDI file enables
none of these features, it must be played exactly as required, with the synthesizer at its default settings.

The effects sends of a voice on a drum channel are not defined by SFe 4.0. Because GS and XG devices set these sends for
each key of a drum kit, a synthesizer may change the reverb, chorus and variation sends of such a voice for each key,
even if no message requests the change. This is an exception to the extension clause above, and a bank cannot rely on
its send generators and modulators on a drum channel. Every other parameter of a single drum key (its pitch, level or
pan, for example) follows the extension clause.

> **Note**
>
> The parameters of single drum keys are planned for SFe 4.1.

A synthesizer must receive every channel message of the required part in every mode, with the exception that in GM mode
the synthesizer ignores CC 0, CC 32 and every non-registered parameter, as most General MIDI devices do. Which device
IDs a synthesizer accepts, and whether it accepts a System Exclusive message with an incorrect checksum, is not defined.
"Channel 10" indicates the tenth channel of every group of 16 channels. In the byte lists, `dd` is the device ID, `n` is
a device number and `cs` is the Roland checksum: 128 minus the sum of the address and data bytes modulo 128, and 0 if
that sum is a multiple of 128.

### 11.1 Modes

A synthesizer is in one of four modes: GM, GS, GM2 or XG. It starts in GS. The mode determines how presets are selected
(section 11.2), the effect of the part mode messages (section 11.6), what GM ignores and, in XG, the drum part
protection of channel 10 (section 11.2.2). A synthesizer should support the following messages, which set the mode. Each
of these messages is a system reset:

| Message                | Bytes                              | Mode |
| ---------------------- | ---------------------------------- | ---- |
| GM1 System On          | `F0 7E dd 09 01 F7`                | GM   |
| GM System Off          | `F0 7E dd 09 02 F7`                | GS   |
| GM2 System On          | `F0 7E dd 09 03 F7`                | GM2  |
| GS Reset               | `F0 41 dd 42 12 40 00 7F 00 41 F7` | GS   |
| GS Exit                | `F0 41 dd 42 12 40 00 7F 7F 42 F7` | GS   |
| GS System Mode Set     | `F0 41 dd 42 12 00 00 7F 0m cs F7` | GS   |
| XG System On           | `F0 43 1n 4C 00 00 7E 00 F7`       | XG   |
| XG All Parameter Reset | `F0 43 1n 4C 00 00 7F 00 F7`       | XG   |

In the GS System Mode Set message, `m` is 0 for MODE-1 or 1 for MODE-2. Both values set the mode to GS and reset the
synthesizer as described below. Any other value is ignored.

A system reset stops every voice (a synthesizer may terminate the voices immediately or let them release) and sets every
channel to the state of sections 11.2.2, 11.3 and 11.4. When a synthesizer starts, every channel must be in the state
that a system reset sets, also in a synthesizer that supports none of these messages.

### 11.2 Preset Selection

This section has no counterpart in SoundFont 2. It defines which preset a MIDI channel plays.

A synthesizer must follow sections 11.2.1 and 11.2.2 and rules 1 and 2 of section 11.2.3. The fallbacks of rule 3 are
a recommendation.

#### 11.2.1 Kinds of Preset

A preset is identified by four values: its program (`wPreset`, 0 to 127), its bank MSB, its bank LSB and its drum
flag (section 6.1).

- A **GM/GS drum preset** has the drum flag set.
- An **XG drum preset** has the drum flag clear and a bank MSB of 120 or 127, in a file that passes the XG test.
- A **drum preset** is either of the two.
- A **melodic preset** is every other preset. This includes a preset at bank MSB 126 (the XG SFX kits) and a preset at
  bank MSB 120 or 127 in a file that fails the XG test.

A file passes the **XG test** if it contains at least one preset at bank MSB 120 or 127, and every such preset (with or
without the drum flag) has one of the following programs: 0 to 9, 16, 17, 24 to 33, 40, 41, 48, 56, 57, 58, 64, 65, 66,
126 or 127. These are the drum kit numbers that XG devices use, counted from 0. If several files are loaded together,
each file is tested separately.

> **Note**
>
> The test exists because many SoundFont 2 banks contain melodic Roland MT presets at bank 127.

The presets are ordered by program, then bank MSB, then bank LSB, with all GM/GS drum presets after the other presets.
"The first" in this section indicates the first in this order. If two presets of a file have the same four values, the
preset that occurs first in `PHDR` is used, and the other preset cannot be selected.

If several files are loaded together, the synthesizer assigns an order of priority to the files. Of the presets with the
same four values, only the preset from the file with the highest priority can be selected. The remaining presets of all
files form one list, ordered as above, and every rule of this section applies to that list.

#### 11.2.2 Channel State and Modes

A channel has a program, a bank MSB, a bank LSB and a drum flag. When CC 0 or CC 32 is received, only its value is
stored. When a Program Change is received, the program is stored and a preset is selected from the four values and the
mode of the synthesizer. A preset is also selected when a synthesizer starts and on a system reset. If no file is loaded
when a synthesizer starts, this preset is selected when the first file is loaded. The effect of messages that are
received before the first file is loaded, and the effect of a later change of the loaded files, are not defined. A part
mode message may also select a preset (section 11.6).

A channel is a drum channel if and only if its selected preset is a drum preset, regardless of its drum flag. Because a
channel without a selected preset plays nothing, this specification does not specify whether such a channel is a drum
channel. Any other effect of a drum channel in a synthesizer is not defined here.

The mode of the synthesizer (section 11.1) determines how the four values are used:

| Mode | Default bank MSB | The variation is chosen by     | A drum channel is chosen by              |
| ---- | ---------------- | ------------------------------ | ---------------------------------------- |
| GM   | 0                | as in GS, but only by SysEx    | the drum flag, on channel 10 or by SysEx |
| GS   | 0                | the bank MSB, the LSB is a map | the drum flag, on channel 10 or by SysEx |
| GM2  | 121              | the bank LSB                   | the bank MSB 120 or 127                  |
| XG   | 0                | the bank LSB                   | the bank MSB 127 or 120                  |

- In GM, CC 0 and CC 32 are ignored. Thus the bank MSB and the bank LSB remain 0 unless a System Exclusive message of
  section 11.6 sets them. In all other respects, GM follows the rules of GS.
- The drum bank MSB is 127 in XG and 120 in GM2.
- When a synthesizer starts and on a system reset, every channel receives program 0, bank LSB 0 and the default bank MSB
  of the mode. Channel 10 of every group of 16 channels is the drum channel: in GM and GS, its drum flag is set, and in
  XG and GM2, its drum flag is clear and its bank MSB is the drum bank MSB of the mode. The drum flag of every other
  channel is clear. In XG and GM2, rule 1 of section 11.2.3 only guards against a drum flag that is set in another
  manner.
- On XG channel 10, a melodic part mode value must be ignored (section 11.6), and a CC 0 message with a bank MSB other
  than 120, 126 and 127 must be ignored and not stored. This is the drum part protection of XG devices, which keeps
  channel 10 on the drum banks. If a request has the bank MSB 126 and an exact match, that preset is played. Because
  that preset is melodic, the channel is then not a drum channel. If a request has the bank MSB 126 and no exact match,
  it belongs to the list of rule 3.2 of section 11.2.3 and not to the list of rule 3.3. Thus it should receive a drum
  preset whenever the file contains one. A synthesizer that selects a fallback here should not select a melodic preset
  while the file contains a drum preset. In GM2, channel 10 can become melodic: a bank MSB other than 120 and 127, such
  as 121, makes it melodic in the same manner as any other channel.
- A synthesizer may allow the user to turn off the drum part protection of XG channel 10, as XG devices do. The drum
  part protection is on by default. If it is off, channel 10 accepts the messages above in the same manner as any other
  channel, and the rules above about the bank MSB 126 on XG channel 10 do not apply to it.
- In GM and GS, on a channel whose drum flag is clear, a bank MSB of 120 or 127 selects an XG
  drum preset only by an exact match (rule 2), and only in a file that passes the XG test. A channel whose drum flag is
  set may fall back to an XG drum preset (rule 3.1). In XG and GM2, the drum flag is not used.

#### 11.2.3 Selecting a Preset

The request consists of the program, the bank MSB, the bank LSB and the drum flag of the channel. List 3.2 below also
depends on the channel itself (XG channel 10) and on its drum part protection.

1. In XG and GM2, if the drum flag of the channel is set, it is cleared before the preset is selected. In this case, the
   bank LSB of the channel also becomes 0, and its bank MSB becomes the drum bank MSB of the mode.
2. A preset with the same four values as the request is selected. In XG and GM2, if the requested bank MSB is 120 or
   127, this preset must be an XG drum preset. Otherwise, the preset is not selected, and the search continues at
   rule 3.
3. If there is no such preset, a synthesizer should use one of the three lists below, which is determined by the
   request. In that list, the first rule that finds a preset selects it. If a file contains no presets, nothing is
   selected.
    1. **The drum flag is set** (GM and GS):
        1. A GM/GS drum preset with the same program and bank LSB.
        2. A GM/GS drum preset with the same program.
        3. A drum preset with the same program, if the program is less than 49 or the preset has the bank MSB 120.
        4. The first GM/GS drum preset.
        5. The first drum preset.
        6. The first preset.
    2. **XG or GM2 with a bank MSB of 120 or 127, or XG channel 10 with a bank MSB of 126 while the drum part
       protection is on:**
        1. An XG drum preset with the same program.
        2. A drum preset with the same program, if the program is less than 49 or the mode is GM2.
        3. The first XG drum preset.
        4. The first drum preset.
        5. The first preset.
    3. **Every other request.** The candidates are the melodic presets with the same program. If there is no candidate,
       the first preset is selected. Otherwise:
        1. GM and GS: the candidate with bank MSB 0 and the same bank LSB.
        2. GM and GS: the candidate with the same bank MSB. XG and GM2, only if the requested bank MSB is 0, the
           requested bank LSB is not 48, 64 or 126, and no candidate has bank MSB 0 with a bank LSB other than 0: the
           candidate whose bank MSB is the requested bank LSB and whose bank LSB is 0.
        3. XG and GM2, only if the requested bank MSB is 64 or 126: the candidate with the requested bank MSB and bank
           LSB 0.
        4. XG and GM2: the candidate with the default bank MSB of the mode (section 11.2.2) and bank LSB 0. If there is
           no such candidate, the candidate with bank MSB 0 and bank LSB 0, which is the same candidate in XG.
        5. XG and GM2: the candidate with the same bank LSB.
        6. The candidate whose bank MSB or bank LSB is equal to the higher of the requested bank MSB and bank LSB. This
           rule is skipped in XG and GM2 if the requested bank LSB is 64.
        7. The first candidate.

If a rule matches several presets, the first of these presets is selected.

If rule 2 does not select a preset, a synthesizer may select a preset other than the preset determined by the lists, or
no preset. A channel without a selected preset plays nothing until a later selection finds a preset. In either case, the
program, the bank MSB and the bank LSB of the channel remain as requested, with the exception of the changes of rule 1.

> **Note**
>
> - Bank MSB 126 is not a drum bank, because the XG SFX kits are rarely intended by a file. An exact match still selects
>   them, as a melodic preset. Only on XG channel 10, a request with no exact match uses the list of rule 3.2. Thus it
>   should select a drum preset whenever the file contains one, because a part mode value cannot make that channel
>   melodic while the drum part protection is on.
> - Above program 48, the kit numbers of GS and XG no longer indicate the same kits. Program 56 is the SFX set in GS and
>   an ordinary kit on later XG devices. Because GM2 numbers its kits in the same manner as GS, rule 3.2.2 has no such
>   limit in GM2, and rule 3.1.3 selects a kit at bank MSB 120, the GM2 drum bank, at any program.
> - In GS, the bank LSB selects the map of a device. Thus a missing variation should fall back to the capital tone of
>   its own map, the preset at bank MSB 0 with the same program (rule 3.3.1).
> - In a bank converted from SoundFont 2, the XG variation at bank LSB 3 is often stored as a preset at bank MSB 3 and
>   bank LSB 0, where rule 3.3.2 finds it, because a SoundFont 2 preset has one bank number (sections 9.1 and 9.2). If a
>   program has a preset at bank MSB 0 and a bank LSB other than 0, its variations are stored by the bank LSB. Thus its
>   other bank MSB values are separate banks, and rule 3.3.2 does not apply to it.
> - Rule 3.3.2 cannot distinguish a SoundFont 2 GS variation from an XG variation. Thus such a bank may answer an XG
>   request with a GS variation.
> - Bank MSB 48, 64 and 126 are separate voice banks on XG devices: extra voices, SFX voices and SFX kits. Because a
>   request with the bank MSB 64 or 126 is for a sound effect, it remains in its bank regardless of its bank LSB, as
>   long as the program has a preset with the bank LSB 0 there (rule 3.3.3).
> - If an XG device does not have a variation, it plays the voice of the program at bank MSB 0 and bank LSB 0 instead
>   (rule 3.3.4). A preset with the same bank LSB on another bank MSB may be an unrelated voice, including on bank
>   MSB 0. Thus a request with the bank MSB 48 receives the voice of rule 3.3.4 if there is one, and not a variation of
>   bank MSB 0.
> - Because GM2 has its base voices on its default bank MSB 121, rule 3.3.4 searches there first. Many banks contain
>   their base voices on bank MSB 0 only, where the same rule finds them next.
> - A request for a variation at bank LSB 48, 64 or 126 is not a request for the bank MSB of that number. Thus rule
>   3.3.2 excludes these values. Rule 3.3.6 only excludes the bank LSB 64. If no earlier rule finds a preset, rule 3.3.6
>   can still answer a request for the bank LSB 48 or 126 with a preset of that bank MSB.

### 11.3 Controllers

Every MIDI controller, with the exception of the illegal and reserved controllers of section 7.4, is a 7-bit modulator
source. The value of a modulator source is never combined with the value of an LSB controller. The data entry (CC 6 with
CC 38, section 11.4) and the bank select (CC 0 with CC 32, section 11.2.2) do use their LSB. None of these four
controllers is a modulator source (section 7.4).

A bank is created for a known initial state: a bipolar modulator from CC 74 leaves the cutoff frequency unchanged only
if CC 74 starts at 64. Thus a synthesizer must assign the following values to the modulator sources when it starts and
on a system reset:

| Controller | Name                         | Default |
| ---------- | ---------------------------- | ------- |
| CC 7       | Volume                       | 100     |
| CC 8       | Balance                      | 64      |
| CC 10      | Pan                          | 64      |
| CC 11      | Expression                   | 127     |
| CC 71      | Resonance                    | 64      |
| CC 72      | Release Time                 | 64      |
| CC 73      | Attack Time                  | 64      |
| CC 74      | Brightness                   | 64      |
| CC 75      | Decay Time                   | 64      |
| CC 76      | Vibrato Rate                 | 64      |
| CC 77      | Vibrato Depth                | 64      |
| CC 78      | Vibrato Delay                | 64      |
| CC 81      | General Purpose Controller 6 | 64      |
| CC 83      | General Purpose Controller 8 | 64      |
| CC 91      | Reverb Send                  | 40      |

The default of every other controller that can be a modulator source is 0.

The defaults of the other sources are as follows:

| Source                  | Default          |
| ----------------------- | ---------------- |
| Pitch Wheel             | 8192, the center |
| Pitch Wheel Sensitivity | 2 semitones      |
| Modulation Depth Range  | 50 cents         |
| Channel Pressure        | 0                |
| Poly Pressure           | 0, for every key |

> **Note**
>
> The reverb send of 40 is the default of GM2, GS and XG. With the default modulators of section 7.3, it is a send of
> about a third. Thus a file that never sends CC 91 still has some reverb, as on the devices for which it was created.

### 11.4 Registered Parameters

This section defines only the parameters of the two tables below. A registered parameter is selected with CC 101 (MSB)
and CC 100 (LSB), and a non-registered parameter is selected with CC 99 (MSB) and CC 98 (LSB). The data entry, CC 6
(MSB) and CC 38 (LSB), sets the parameter that was selected last, registered or non-registered. When one of the
parameters below is selected, the stored data entry, MSB and LSB, is set to 0.

When CC 98 or CC 99 is received, no registered parameter is selected any longer, even if the synthesizer does not
support the non-registered parameter. Thus a data entry for the non-registered parameter never changes a registered
parameter.

In GM, every non-registered parameter, including one that is not listed below, is still selected in this manner, and a
data entry for it then has no effect.

The registered parameters are as follows. The data value is `v = msb * 128 + lsb`. When either of the two data entry
controllers is received, the parameter is set with the stored value of the other controller.

| RPN (MSB, LSB) | Name                    | Value                                                        | Default     |
| -------------- | ----------------------- | ------------------------------------------------------------ | ----------- |
| 0x00, 0x00     | Pitch Wheel Sensitivity | the data MSB in semitones plus the data LSB in cents (1)     | 2 semitones |
| 0x00, 0x05     | Modulation Depth Range  | the data MSB in semitones plus the data LSB in 100/128 cents | 50 cents    |
| 0x7F, 0x7F     | Null                    | no parameter is selected, and a data entry does nothing      | selected    |

- (1) The Pitch Wheel Sensitivity has no maximum other than the limit of its source (section 7.2). A data LSB greater
  than 99 still adds that number of cents.
- The Pitch Wheel Sensitivity and the Modulation Depth Range are modulator sources (section 7.2). They have no
  effect other than through the modulators of the bank.
- The channel fine and coarse tuning (0x00, 0x01 and 0x00, 0x02) and the data increment and decrement (CC 96 and CC 97)
  are not defined.

A synthesizer should support the following non-registered parameters, which set a controller. When the data entry MSB
(CC 6) is received, its value becomes the value of the controller. The data entry LSB (CC 38) has no effect:

| NRPN (MSB, LSB) | Controller           |
| --------------- | -------------------- |
| 0x01, 0x08      | CC 76, vibrato rate  |
| 0x01, 0x09      | CC 77, vibrato depth |
| 0x01, 0x0A      | CC 78, vibrato delay |
| 0x01, 0x20      | CC 74, brightness    |
| 0x01, 0x21      | CC 71, resonance     |
| 0x01, 0x63      | CC 73, attack time   |
| 0x01, 0x64      | CC 75, decay time    |
| 0x01, 0x66      | CC 72, release time  |

### 11.5 Channel Mode and Pedal Controllers

A Note On with a velocity of 0 is a note-off, as specified by MIDI 1.0.

CC 64 is also a modulator source (section 11.3), and a modulator from CC 64 follows each change, as for any other
controller. CC 120 to 127 are not modulator sources (section 7.4).

| Controller     | Name                  | What it does                                                                                                   |
| -------------- | --------------------- | -------------------------------------------------------------------------------------------------------------- |
| CC 64          | Sustain Pedal         | At 64 or above, a note-off holds its voices. Below 64 they are released.                                       |
| CC 120         | All Sound Off         | Terminates every voice of the channel immediately, without its release (section 8.1 allows smoothing the cut). |
| CC 121         | Reset All Controllers | Resets the controllers as specified by RP-015, see below.                                                      |
| CC 123         | All Notes Off         | A note-off for every voice of the channel, see below.                                                          |
| CC 124 and 125 | Omni Off and On       | As All Notes Off.                                                                                              |
| CC 126 and 127 | Mono and Poly On      | As All Notes Off, as specified by MIDI 1.0. Mono mode is not defined here.                                     |

- All Notes Off acts as a note-off for every voice of the channel. Thus the voices are held while the sustain pedal is
  down, and are released when it goes up.
- All Notes Off also releases the voices whose `ignoreNoteOff` value is 1, which a note-off would not release, even
  while the sustain pedal is down.
- A voice whose `ignoreNoteOff` value is 1 is not held by the sustain pedal.
- Reset All Controllers follows the MIDI recommended practice RP-015. It sets the pitch wheel to its center, the channel
  and poly pressure to 0, CC 1 to 0, CC 11 to 127, CC 64 to 67 to 0 and the selected parameter numbers to null. It does
  not change the bank selects, the program, CC 7, CC 10, CC 70 to 79, CC 91 to 95 or the values set through registered
  or non-registered parameters. Every other controller also retains its value, as in GS and XG devices and as allowed by
  RP-015 if it is documented. If Reset All Controllers lowers CC 64 below 64, the voices held by the sustain pedal are
  released, as with a CC 64 message.
- CC 0, CC 32, CC 6, CC 38 and CC 98 to 101 are described in sections 11.2 and 11.4. Portamento (CC 5, CC 65 and CC 84),
  the sostenuto pedal (CC 66) and the data increment and decrement (CC 96 and CC 97) are not defined here and are left
  to the synthesizer. As far as this specification defines, every other controller acts only through the modulators of
  the bank.
- SoundFont 2 section 9.2, which SoundFont 2 does not consider to be part of its specification, describes CC 66 as the
  soft pedal and CC 67 as the sostenuto pedal. MIDI 1.0 defines them the other way round, and this specification follows
  MIDI 1.0: CC 66 is the sostenuto pedal and CC 67 is the soft pedal (section 7.3).

### 11.6 System Exclusive Aliases

The following messages have the same effect as a channel message. A synthesizer should support these messages, and must
treat each of these messages that it supports exactly as the message or parameter it stands for. Thus a value sent in
either manner results in the same sound. The value 0 of the two part pan messages is not defined (section 11.6.4).

The messages that stand for CC 0 and CC 32 (TONE NUMBER, TONE MAP NUMBER, BANK SELECT MSB and BANK SELECT LSB) are an
exception in GM. GM ignores the two controllers, but not these messages. Thus these messages set the bank MSB or the
bank LSB of the channel in GM as well, and a Program Change then uses the bank of the channel.

An alias of a registered parameter sets the value of that parameter directly, and BEND PITCH CONTROL sets it with 0
cents. Such an alias does not change which parameter is selected, and does not affect the stored data entry. Thus a
later data entry still sets the parameter that was selected last.

A GS message consists of `F0 41 dd 42 12`, three address bytes, the data and `cs F7`. An XG message consists of
`F0 43 1n 4C`, three address bytes, the data and `F7`. This section only defines a message that begins at a listed
address and contains the data of that one parameter. A message that begins within a parameter, or that contains data for
several parameters, is not defined here.

GS USE FOR RHYTHM PART (section 11.6.2) and XG PART MODE (section 11.6.3) are the part mode messages. In every mode,
both messages have the same effect. The data byte is the part mode value: 0 indicates melodic, and any other value
indicates drum. The part mode value is not stored. Thus a message that repeats the value of an earlier message still has
its effect, which depends on the mode:

- In GM and GS, the drum flag is set for a drum value and cleared for a melodic value, the bank MSB becomes 0 and the
  bank LSB remains unchanged. The channel then stores program 0 and selects it.
- In XG and GM2, the drum flag is cleared. A drum value sets the bank MSB to the drum bank MSB of the mode unless the
  bank MSB is already 120 or 127, and a melodic value sets the bank MSB to the default bank MSB of the mode. The bank
  LSB remains unchanged. Then:
    - A drum value on a channel that was not a drum channel before the message stores program 0 and selects it.
    - Otherwise, unless the value is a drum value and the bank MSB was already 120 or 127, the stored program of the
      channel is selected again.
    - Whether a channel without a selected preset (section 11.2.3) was a drum channel before the message is not
      defined.
- On XG channel 10, a melodic value must be ignored while the drum part protection is on (section 11.2.2).

#### 11.6.1 Master Parameters

This specification does not define master parameters, such as a master volume, tuning, key shift, pan or balance,
or the messages that set them (the universal Master Volume, Master Balance, Master Fine Tuning and Master Coarse
Tuning, and the GS and XG master messages). They do not depend on the sound bank, and are left to the synthesizer.

#### 11.6.2 GS Part Parameters

The address is `40 1x aa`, `40 2x aa` or `40 4x aa`. `x` indicates the part: 0 is channel 10, 1 to 9 are channels 1 to 9
and A to F are channels 11 to 16. An address that begins with `50` in place of `40` indicates the same part of the
second group of 16 channels.

| Address | Name                 | Stands for                                                                                                                                          |
| ------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1x 00` | TONE NUMBER          | CC 0 with the first data byte, then a Program Change with the second                                                                                |
| `1x 15` | USE FOR RHYTHM PART  | the part mode value (section 11.6), 0 is melodic and any other value is a drum channel. In XG and GM2 it acts as the XG PART MODE of section 11.6.3 |
| `1x 19` | PART LEVEL           | CC 7                                                                                                                                                |
| `1x 1C` | PART PANPOT          | CC 10                                                                                                                                               |
| `1x 21` | CHORUS SEND LEVEL    | CC 93                                                                                                                                               |
| `1x 22` | REVERB SEND LEVEL    | CC 91                                                                                                                                               |
| `1x 2C` | DELAY SEND LEVEL     | CC 94                                                                                                                                               |
| `1x 30` | TONE MODIFY 1        | CC 76, vibrato rate                                                                                                                                 |
| `1x 31` | TONE MODIFY 2        | CC 77, vibrato depth                                                                                                                                |
| `1x 32` | TONE MODIFY 3        | CC 74, brightness                                                                                                                                   |
| `1x 33` | TONE MODIFY 4        | CC 71, resonance                                                                                                                                    |
| `1x 34` | TONE MODIFY 5        | CC 73, attack time                                                                                                                                  |
| `1x 35` | TONE MODIFY 6        | CC 75, decay time                                                                                                                                   |
| `1x 36` | TONE MODIFY 7        | CC 72, release time                                                                                                                                 |
| `1x 37` | TONE MODIFY 8        | CC 78, vibrato delay                                                                                                                                |
| `2x 04` | MOD LFO1 PITCH DEPTH | RPN 5 with `v = round(6.4 * value)`, which is `5 * value` cents rounded to a step of RPN 5 (1)                                                      |
| `2x 10` | BEND PITCH CONTROL   | RPN 0, `value - 64` semitones, at least 0 and at most 24                                                                                            |
| `4x 00` | TONE MAP NUMBER      | CC 32                                                                                                                                               |

(1) Roland devices scale this parameter as 0 to 600 cents over 0 to 127, about 4.72 cents per step. SFe uses 5 cents per
step, so that the default value of 10 indicates exactly the 50 cents of the RPN 5 default.

#### 11.6.3 XG Part Parameters

The address is `08 pp aa`, where `pp` is the part from 0 to 63. Part `pp` is channel `pp + 1`.

| Address `aa` | Name               | Stands for                                                                                                             |
| ------------ | ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `01`         | BANK SELECT MSB    | CC 0                                                                                                                   |
| `02`         | BANK SELECT LSB    | CC 32                                                                                                                  |
| `03`         | PROGRAM NUMBER     | Program Change                                                                                                         |
| `07`         | PART MODE          | the part mode value (section 11.6), 0 is melodic and any other value is a drum channel                                 |
| `0B`         | VOLUME             | CC 7                                                                                                                   |
| `0E`         | PAN                | CC 10                                                                                                                  |
| `12`         | CHORUS SEND        | CC 93                                                                                                                  |
| `13`         | REVERB SEND        | CC 91                                                                                                                  |
| `14`         | VARIATION SEND     | CC 94                                                                                                                  |
| `15`         | VIBRATO RATE       | CC 76                                                                                                                  |
| `16`         | VIBRATO DEPTH      | CC 77                                                                                                                  |
| `17`         | VIBRATO DELAY      | CC 78                                                                                                                  |
| `18`         | FILTER CUTOFF      | CC 74                                                                                                                  |
| `19`         | FILTER RESONANCE   | CC 71                                                                                                                  |
| `1A`         | EG ATTACK TIME     | CC 73                                                                                                                  |
| `1B`         | EG DECAY TIME      | CC 75                                                                                                                  |
| `1C`         | EG RELEASE TIME    | CC 72                                                                                                                  |
| `20`         | MW LFO PMOD DEPTH  | RPN 5 with `v = round(6.4 * min(value, 40))`, which is `5 * value` cents rounded to a step of RPN 5, at most 200 cents |
| `23`         | BEND PITCH CONTROL | RPN 0, `value - 64` semitones, at least 0 and at most 24                                                               |

#### 11.6.4 Random Pan

The value 0 of GS PART PANPOT and of XG PAN is not defined by this specification. Some devices interpret it as a random
pan position for every note, which is a feature allowed by section 11.
