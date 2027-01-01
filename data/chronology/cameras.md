## When the photographs were taken

The dates are in `data/chronology/cameras.json`, one photograph to a line, under the letters of the viewer. A year with a fraction is a decimal year: 1878.42 is June 1, 1878. The two bounds are the earliest and the latest date the evidence allows. The best date is an estimate inside them. Captions in the libraries are often later than the pictures, so a bound that rests on a caption says so in the file.

Many bounds rest on buildings. `chronology/seen.json` lists, for each photograph, the buildings that stand in it, the ones that are not there yet and the ones that are gone. `python3 photo_dates.py` turns the list into bounds and names the building behind each one.

| Photograph | Earliest | Latest | Best | Reason |
|---|---|---|---|---|
| A · Front Street south | 1878.42 | 1879.56 | 1878.8 | Later than G, which lacks a tall store seen here, and earlier than the mill fire of July 1879. |
| B · Windward and the shed | 1876 | 1878.42 | 1877 | The Windward is a wreck, and the Petersons came in 1876. Shops of the print of 1878 are missing. |
| C · Front Street north | 1878.42 | 1884 | 1879.3 | Later than G, which lacks two tall stores seen here. |
| D · Yesler’s steam mill | 1871 | 1877 | 1874 | The mill stands, and the lamps suggest 1874 or later. |
| E · Kellog · Front Street | 1874.9 | 1878.42 | 1877.4 | Later than AI, which lacks a store seen here, and before a shop on the print of 1878; full leaf. |
| F · Peterson · From the wharf | 1878.4 | 1878.75 | 1878.42 | Lettered 1878; the survey sets June 1. |
| G · The Elephant Store | 1878 | 1878.42 | 1878.3 | Captions of 1878; the tall stores of the print of 1878 are not built. |
| H · North from Mill Street | 1878.42 | 1883.5 | 1879.5 | Later than G. The shops on the ground of the brick market of 1884 stand. |
| I · Occidental Grocery | 1877.5 | 1884.6 | 1883 | The stair in the alley is gone, which E still has, and No. 17 of the map of 1884 is built. Dorpat judges about 1883 from the brick. |
| J · Occidental Hotel | 1881.73 | 1881.75 | 1881.74 | The Garfield memorial of September 27, 1881. |
| K · Mill Street east | 1874.9 | 1883.9 | 1878 | The brick corner store stands, which AI of 1875 or later lacks, and the wooden Occidental Hotel. |
| L · Mill Street west | 1874.9 | 1879.57 | 1876.5 | The brick corner store stands, which AI of 1875 or later lacks. The lettered 1874 is wrong; an album copy has 1876. |
| M · Commercial Street north | 1877 | 1879.9 | 1878 | Bank of 1875 and church tower of 1877; another stove sign than N. |
| N · Commercial Street shops | 1880.04 | 1881.58 | 1880.9 | The Opera House of November 1879 stands, and a store has moved since O. |
| O · Commercial Street in snow | 1880.02 | 1880.04 | 1880.03 | Lettered January 10, 1880. |
| P · The Lava Beds | 1865 | 1877.6 | 1872.5 | No church tower of 1877; captions of about 1872; the gables on Mill Street stand. |
| Q · Cherry from Front | 1872 | 1879.9 | 1878 | Cherry is rougher than in R of January 1880, and the trees are in leaf. |
| R · The January snowfall | 1880.02 | 1880.04 | 1880.03 | Lettered January 10, 1880. |
| S · Peterson · Columbia hillside | 1878.3 | 1878.8 | 1878.45 | The same scow and shed as in F. |
| T · Across the bay · First Hill | 1879.57 | 1881.58 | 1880.4 | After the fire of July 1879; no Stetson and Post block. |
| U · Denny Hill · Judkins panorama | 1884.73 | 1884.92 | 1884.83 | One panorama with CO, which has the bare walls of the Opera House. |
| V · Pike valley · the university | 1877 | 1879.57 | 1878.42 | Lettered 1878; one panorama with W. |
| W · Pike valley · Elliott Bay | 1877 | 1879.57 | 1878.42 | Lettered 1878; one panorama with V. |
| X · Across the clearing | 1871 | 1875 | 1872.5 | Houses of 1871 stand, and more forest than in Y. |
| Y · Prosch · up Third Avenue | 1872 | 1877 | 1874.8 | Baptist church of 1872; captions of 1874 to 1876. |
| Z · Second Avenue from above | 1880.4 | 1883 | 1882.7 | Yesler’s College stands, built in 1880; the library has 1882, perhaps by Watkins. |
| AA · Savery residence · looking north | 1884.72 | 1884.9 | 1884.74 | A horsecar, but the car stable that stands in CO is missing. |
| AB · From the cupola to the mill | 1871.96 | 1875.95 | 1872.8 | The building of Stone & Burnett of early 1872 stands. A garden is where the parsonage stood later. |
| AC · South of Yesler’s wharf | 1880.4 | 1882.8 | 1881 | Yesler’s College of 1880 stands, and the mill that burned in July 1879 is gone. A barn seen here is gone in September 1882. |
| AD · Front Street from Washington | 1870.6 | 1872.26 | 1872.05 | School of 1870, and no building of Stone & Burnett, which was open by April 1872. |
| AE · First Yesler home · 1859 | 1859 | 1860.33 | 1859.95 | Lettered 1859 on a later copy; Clark died in April 1860. |
| AF · From Front toward the Pioneer house | 1858.5 | 1860.33 | 1859.5 | Clark's first picture, by Dorpat; he died in April 1860. |
| AG · Robinson · The settlement | 1869 | 1870 | 1869.55 | Robinson's panorama of July 1869. |
| AH · Commercial Street · San Francisco Hotel | 1865.5 | 1870.6 | 1869 | No school of 1870; later than AV. |
| AI · Commercial from Main · Peiser copy | 1874.9 | 1877 | 1875.5 | The stone wall of the Horton bank of 1875, and no church tower of 1877. |
| AJ · Commercial · Pony Saloon | 1870.6 | 1872.26 | 1872.05 | School of 1870, and no building of Stone & Burnett, which was open by April 1872. |
| AK · East boardwalk · Dispatch | 1873 | 1875.7 | 1874.3 | Same lamp and barber pole as AM. |
| AL · Arlington House from King | 1881.3 | 1882.7 | 1881.7 | Stetson and Post block, but no courthouse of 1882. |
| AM · Commercial · Washington crossing | 1873 | 1875.7 | 1874.3 | Schwabacher store of 1872, but no Horton bank of 1875. |
| AN · Jennings and San Francisco Store | 1876 | 1880.03 | 1877.7 | A store stands where it does in O and has moved in N. |
| AO · Dexter Horton bank | 1875.4 | 1878 | 1876 | Horton bank of 1875; lower walk than in M. |
| AP · Felker House · Jackson Street | 1870 | 1878.1 | 1873.1 | Open water where the coal wharf and its yard came in 1877. |
| AQ · Felker House · from the coal wharf | 1882.5 | 1882.8 | 1882.7 | Watkins plate 5214, late summer of 1882. |
| AR · Peninsula from Denny Hill | 1872.5 | 1875.95 | 1872.65 | The Brown Church has its mansard roof of 1872. No Windward on the shore, so before December 1875. |
| AS · King Street · railway yard | 1880.33 | 1880.62 | 1880.55 | Panorama of the summer of 1880, with AT, by the shadows. The library has October 15, 1880. |
| AT · The sash and door works | 1880.33 | 1880.62 | 1880.55 | Panorama of the summer of 1880, with AS. |
| AU · Beacon Hill · the southern flats | 1882.5 | 1882.8 | 1882.7 | Watkins plate, September 1882. |
| AV · Across the livery stable to Mill | 1864.5 | 1865.99 | 1865.5 | Sammis, 1865. |
| AW · Plummer home · Jackson and Occidental | 1870 | 1885 | 1878 | Thin evidence; a Peterson stereo of the house is of the late 1870s. |
| AX · Plummer home · west porch | 1861 | 1866.99 | 1865 | Sammis, who worked here in the 1860s. |
| AY · Peterson dock panorama · Denny Hill | 1878.4 | 1878.75 | 1878.42 | Taken with F. |
| AZ · Front Street before the fill | 1869 | 1870 | 1869.55 | Robinson's view of 1869, as Dorpat has it. |
| BA · Winter on the waterfront | 1870.9 | 1872.3 | 1872.05 | School of 1870, and the Brown Church before its second storey of the summer of 1872; snow. |
| BB · Pike Street coal wharf · in ruins | 1880 | 1882.99 | 1881.5 | Only the piles of the Pike Street wharf are left. |

**Order between the pictures.** AF, AE, AV, AG. AV before AH. AH and AZ come before BA. BA comes before AR, BO and BP, because the Brown Church got its mansard roof in the summer of 1872. AR was taken from the same yard as BO and BP. AD and AJ before AB, which has the building of Stone & Burnett (S132), and before AK and AM, which have the brick store of Schwabacher. AJ before AI. AI before E, K, L and BR, because the brick corner of Mill and Commercial and the store beside the hotel come after the bank of 1875. AD before AK and AM. X before Y. AO, M, N. AN before N and O before N. AA before U and CO, by the stable. U and CO before CK, and CK before CP, by the Opera House, which is bare walls, then a frame, then finished. B and G before C and H, and G before A. Q before R. P before L, because the shops on Mill Street are new in L. G and AY before AC. A before the mill fire of July 1879, and AC after it. W before Z. F, S and AY are one season, and so are AK and AM. V and W are one panorama, and so are AS and AT. AF before AE rests on Dorpat, X before Y on the forest only, and AD before AK and AM on the missing lamps.

**What stays open.** E, L and BR are lettered 1874 in one hand, and the buildings in them are later. The survey has January 1878 for E, and its trees are in leaf. How long after 1875 L and BR were taken is open, and their best dates follow an album copy of L that says 1876. The lamps in D, AK and AM could date those pictures to 1874 or later, if they burned gas. I, K, P, AH, AP and AW have thin evidence. AP is earlier than the coal wharf of 1877, but the year within its range is a guess. In AZ and BA the model shows the Brown Church with its later roof, because the low church before it (R251) is not modelled. AQ stands on the old coal wharf in 1882, and when its new decks came is a guess.

**Where this leaves the survey file.** The windows of `controls.json` are bounds from the survey points. S is set to 1878, not 1880 to 1881, because of the scow in F. AK and AM may run past 1873, because of the lamps. AP and AR end earlier than their captions, because of the coal wharf and the wreck of the Windward. B may start in 1876, when the Petersons came. The other differences are of a few months.

## Photographs of the later town

BC to DA are 51 more pictures with a camera in Viewfinder. They are in the filmstrip after BB, and each opens its own year. The buildings of 1878 were not fitted to them. They were used to date the buildings after 1878. Only the first reason stands here, all of them with the sources are in `data/cameras.json`.

| Photograph | From | To | Best | Why |
| --- | --- | --- | --- | --- |
| BC · Beacon Hill · homes near Dearborn Street | 1882.5 | 1882.8 | 1882.7 | Carleton Watkins worked in Seattle in the late summer of 1882, and this plate belongs to that visit. |
| BD · Denny Hill · toward Lake Union | 1889.6 | 1893.5 | 1891.2 | Dorpat gives the early 1890s and no closer date. |
| BE · Denny Hill · Belltown and the Sound | 1882.5 | 1882.85 | 1882.74 | Watkins 5227, listed with 1882, with the ship of plate 5226. Bell’s hotel of 1883 is not there. The shadows of the eaves give late September or early October, near ten to two by the sun. |
| BF · First Hill · north to Lake Union | 1891 | 1893.5 | 1892.598 | Dorpat dates it to about 1892. McDonald is only in the city directory of 1892 and 1893. August by the shadows and the leaves. |
| BG · Denny Hill · toward Capitol Hill | 1891 | 1893.5 | 1892.6 | Dorpat dates McDonald’s pictures by the city directory, which names the photographer only in 1892 and 1893. |
| BH · Robinson · The harbor | 1869 | 1870.6 | 1869.55 | Robinson made this panorama from the upper floor of Plummer’s hall at Main and Commercial Streets. |
| BI · Robinson · Denny Hill | 1869 | 1870.6 | 1869.55 | Robinson made this panorama from the upper floor of Plummer’s hall at Main and Commercial Streets. |
| BJ · Robinson · The university | 1869 | 1870.6 | 1869.55 | Robinson made this panorama from the upper floor of Plummer’s hall at Main and Commercial Streets. |
| BK · Cherry Street in snow | 1864.9 | 1876.2 | 1875.05 | The date is weak. Prosch, who lived in the town, wrote 1869 or 1870. |
| BL · Fourth Avenue south from Seneca | 1871.95 | 1876 | 1873 | Prosch’s albums give 1870 for one print and 1872 for another, and the library says 1873 to 1875. |
| BM · Fourth of July arch at Pioneer Place | 1865.5 | 1868.51 | 1868.5 | The sources disagree. Library captions say 1865 or about 1866. |
| BN · Dexter Horton’s bank after the fire | 1889.43 | 1889.6 | 1889.45 | The bank burned on 6 June 1889. The guard, the smoke and the uncleared street fit the first days after the fire. |
| BO · Denny Hill · Moore’s panorama, the town | 1872.5 | 1873.6 | 1872.56 | Prosch wrote 1871 on one copy, the library says probably 1873, and Dorpat gives 1872. By the shadows and the tide July 23 or 24, 1872, about 3:40 pm. July 9 is the next best. |
| BP · Denny Hill · Moore’s panorama, the university | 1872.5 | 1873.6 | 1872.56 | Prosch wrote 1871, the library says probably 1873, and Dorpat gives 1872. By the shadows and the tide July 23 or 24, 1872, about 3:40 pm. July 9 is the next best. |
| BQ · Third Avenue · Dexter Horton’s home | 1885.95 | 1888.5 | 1888.149 | The house next door is in scaffolds. CP does not have it yet and the map of April 1888 has it. Late winter by the shadows and the bare trees. |
| BR · Commercial Street north | 1874.9 | 1879.55 | 1876.5 | The brick corner store stands, which AI of 1875 or later lacks. The lettered 1874 is wrong. |
| BS · King Street wharf · the Stetson and Post mill | 1882.5 | 1882.8 | 1882.7 | Carleton Watkins worked in Seattle in the late summer of 1882, and this plate belongs to that visit. |
| BT · Peterson panorama · toward the university | 1878 | 1878.99 | 1878.42 | The year is lettered on the picture. The library dates another print of the same panorama to May 1878. |
| BU · Front Street south from the Belltown ravine | 1882.9 | 1887.5 | 1884.5 | The year is weak. Dorpat gives the middle of the 1880s and links the fill to the grading of First Avenue in 1882 and 1883, or to the work for the horsecars of 1884. The shadows of the rail give a summer evening, near six by the sun. |
| BV · Denny Hill · the town and Mount Rainier | 1884.6 | 1887.99 | 1886.5 | Prosch’s album has the same picture under the words “Seattle in 1886”. |
| BW · Ocean Dock from King Street | 1887.4 | 1889.43 | 1888.2 | The library says about 1885, but the picture is later. |
| BX · Beacon Hill · the railway trestles | 1883.95 | 1884.7 | 1884.15 | Dorpat dates it to the end of December 1883 or, more likely, early 1884. |
| BY · Central School tower · north to Queen Anne Hill | 1883.6 | 1887.85 | 1887.5 | Dorpat thinks 1887 most likely. The school burned in April 1888, and the trees are in full leaf. |
| BZ · Pike Street toward the university | 1883.1 | 1884.9 | 1883.9 | Two captions disagree. Prosch wrote 1883, and the back of the library’s print says 1884. |
| CA · King Street wharf · the town in 1882 | 1882.5 | 1882.8 | 1882.7 | Carleton Watkins worked in Seattle in the late summer of 1882, and this plate belongs to that visit. |
| CB · Denny Hill · south-east to First Hill | 1884.6 | 1887.85 | 1886.6 | Prosch’s album gives 1886 and names the buildings. |
| CC · King Street wharf · the town and the Central School | 1887 | 1888.27 | 1888 | At the far left a thin spire stands inside a scaffold. |
| CD · Waterfront from the bay · the Opera House | 1885 | 1887.4 | 1886.2 | The Opera House opened in December 1884. The railway trestle of 1887 does not yet run in front of the shore. |
| CE · First Hill · over the town to Denny Hill | 1884.95 | 1886.9 | 1885.6 | The Colman house looks finished, and the map of August 1884 calls it not completed. |
| CF · Waterfront from the bay · Moore's panorama | 1885 | 1887.4 | 1886.2 | Dorpat names George Moore and gives 1886 as a likely date. |
| CG · Beacon Hill · Peiser's panorama, the town | 1884.6 | 1886.9 | 1885.5 | Dorpat gives 1884 for this panorama, and in other places 1884 to 1885. |
| CH · Beacon Hill · Peiser's panorama, the bay and the trestles | 1884.6 | 1886.9 | 1885.5 | Dorpat gives 1884 for this panorama, and in other places 1884 to 1885. |
| CI · Second Avenue south from Pike Street | 1885.4 | 1886.55 | 1885.47 | An evening near midsummer, by the shadow of a gable on the car stable. Horsecars began to run on 23 September 1884, so the 1884 on the plate and the June 1884 in Viewfinder are too early. |
| CJ · The horsecar stable at Second and Pike | 1885 | 1889.3 | 1886.5 | The museum writes that the company bought the corner and built the stable in 1885, when the line was carried on to Belltown. |
| CK · Second Avenue and the unfinished Opera House | 1884.83 | 1885.3 | 1884.9 | A pointed frame stands where the dome of the Opera House came. CO has no frame yet. |
| CL · First Hill · the Central School and the hospital spire | 1886.9 | 1888.27 | 1888 | The spire behind the school falls where the great tower of the hospital should be, and the repository dates that tower to 1887. |
| CM · First Hill · two spires in the winter of 1888 | 1887.8 | 1888.27 | 1888 | Dorpat gives the winter of 1887 to 1888 as most likely, and the library says probably 1888. |
| CN · Denny Hill · south-east to First Hill, winter | 1885.2 | 1887.2 | 1886 | Dorpat dates the panorama to 1885 and writes that this half is the later of the two. |
| CO · Denny Hill · Judkins's panorama, the town and the bay | 1884.73 | 1884.92 | 1884.83 | The Opera House of December 1884 is bare walls, and the rails of September 1884 are laid. |
| CP · Denny Hill · Second Avenue and the bay, summer | 1885.15 | 1886.9 | 1885.6 | The Swedish church was dedicated on 22 February 1885. |
| CQ · Ocean Dock from the King Street wharf | 1887.4 | 1888.5 | 1888.2 | The museum has 1888, and Dorpat gives most likely 1887. |
| CR · The Yesler mansion and the new court house | 1891.22 | 1901 | 1893.4 | The cable cars on James Street began on 19 March 1891, and the court house on the hill opened in June 1891. |
| CS · Oxen and a train of logs on the trestle | 1885 | 1887.55 | 1887.5 | The lettered print gives 4 July 1887, and the flags on the oxen fit the day. |
| CT · Denny Hotel · Capitol Hill and First Hill | 1890.95 | 1893.5 | 1892.3 | A store stands on ground that is open in Koch’s view of December 1890. |
| CU · The great fire · 6 June 1889 | 1889.42 | 1889.44 | 1889.43 | The fire began at about half past two on 6 June 1889, and the picture shows its first hour. |
| CV · After the fire · Dexter Horton's bank and the hill | 1889.44 | 1889.7 | 1889.5 | The fire was on 6 June 1889. Tents are up and new scaffolds are being raised, so some weeks have passed. |
| CW · The new docks and the rebuilt town | 1890 | 1890.95 | 1890.7 | The six-storey Bailey Block of Koch’s view is not there yet. |
| CX · Columbia Street and the Rainier Hotel | 1890.2 | 1890.95 | 1890.88 | The camera stands at the height of the cupola of the Hinckley Block, whose rooms Warner & Randolph used, and the new Fire Department Headquarters of 1 November 1890 shows its belfry. The trees are bare. The houses at 314-324 Columbia, the first of which Koch draws in December 1890, are not there. |
| CY · Denny Hill · Third Avenue, 1903 | 1903.18 | 1903.99 | 1903.38 | Rails for the car line of the Washington Hotel are being laid up Third Avenue. James Moore bought the hotel on 6 March 1903 and opened it in May. The Lumber Exchange, opened about 1 March 1903, is there, and Engine House No. 2 has not yet been moved for the regrade of Pine of the same year. The library says about 1895, but the stack at the right belongs to the New Post Station of 1900 to 1902. The afternoon of a day in May, by the shadows. |
| CZ · Court house hill · the business streets and the bay | 1891.4 | 1892.95 | 1891.6 | The court house opened in June 1891, and the Seattle Theatre of 1892 is missing. |
| DA · Court house hill · north to the Rainier Hotel and the school | 1891.4 | 1892.7 | 1891.6 | The court house opened in June 1891, and Plymouth Church has no tower. |
| DB · Kikisoblu at home · the cabin of 1891 | 1891 | 1896.42 | 1893.3 | The cabin was built in 1891, and she died in 1896; trees coming into leaf. The year is a guess. |
| DC · Kikisoblu at home · the older cabin | 1890 | 1890.99 | 1890.5 | The visit of F. Jay Haynes in 1890. |
| DD · From the bay · the hillside of cabins | 1893.6 | 1905 | 1894.4 | The Ripley of the map of 1893 is the Hotel York by now. |
| DE · Yesler’s cookhouse · Commercial Street | 1858.5 | 1866.54 | 1860 | The cookhouse came down in July 1866. Dorpat takes it for the work of E. A. Clark, who died in April 1860. Prosch dates it 1860 in his album. The library says 1866 for another print. |
| DF · Kellogg’s drug store and the gallery of Sammis | 1864.5 | 1867 | 1865.5 | The Gazette of 1865 has the gallery as new. |
| DG · The Stimson mills from the log pond | 1891 | 1892.99 | 1891.9 | The library’s years for Warner & Randolph. The pump house of the map of 1893 is not there yet. |
| DH · Fremont from Queen Anne Hill · the tannery and the mill | 1890.78 | 1892.9 | 1891.3 | Poles of the trestle of October 1890 stand in the bay. The back of the print says about 1891. |
| DI · Fremont from Queen Anne Hill · before the trestle | 1888.6 | 1892.9 | 1890.5 | No poles in the bay, so it is taken to be earlier than DH. The year is a guess. |
| DJ · Fremont from the trestle on Lake Union | 1893 | 1893.99 | 1893.4 | Dated by the photographer, Clarence L. Andrews. |
| DK · Logs in Lake Union at Fremont | 1892 | 1892.99 | 1892.5 | Dated by the photographer, Clarence L. Andrews. |
| DL · Brooklyn and Portage Bay from Denny Hall | 1895.5 | 1897.5 | 1896.4 | The first students came to Denny Hall in 1895. |
| DM · The Latona Bridge | 1890.8 | 1891.5 | 1891.2 | Before the dedication of 1 July 1891, with no wire on the bridge yet. The day is a guess. |
| DN · The Coppins Water Works | 1888.3 | 1899.9 | 1892.5 | The library and the museum have 1890. DR and DS of about 1891 show no smoke pipes and no wind wheel, and the map of 1893 has a pipe. |
| DO · The Coppins Water Works in colour | 1888.3 | 1899.9 | 1892.5 | The negative of DN. |
| DP · The Coppins Water Works from Ninth and Cherry | 1893.6 | 1899.9 | 1894.4 | Shops stand on Ninth that are not on the map of 1893. |
| DQ · The tower of the Coppins Water Works from the Haller house | 1890 | 1899.9 | 1893.4 | The brick Central School of 1890 stands, and one of the two smoke pipes is gone. |
| DR · From the water tower · east over Terry | 1890 | 1893.3 | 1891 | The Ranke house of 1890 stands. The double house at 814 Tenth, on the map of 1893, does not. |
| DS · From the water tower · north to Marion | 1890 | 1893.3 | 1891 | It joins DR. |
| DT · From the water tower · south-east to the Haller house | 1891.1 | 1893.3 | 1891.25 | The stack of the Union Trunk Line, whose cars ran from March 1891, smokes behind the Haller house. 616 Terry, on the map of 1893, is still a lawn. A bare sapling speaks for spring. The year is a guess. |
| DU · The Yesler-Leary Building | 1883.9 | 1887 | 1884.4 | The library has 1883 to 1889. Dorpat shows the same print with the building when it was new. The sign of F. C. Young & Co. is also in DV. The year is a guess. |
| DV · The Yesler-Leary Building with its weather vane | 1883.9 | 1887.99 | 1885.6 | The library has 1885 to 1887. The sign on the wall of the walk is the one of DU, so it is put early in that span. That is a guess. |
| DW · Front Street north from Mill | 1887.15 | 1887.6 | 1887.22 | The library has about 1887, from the back of the print. The bills are for a play of 23 March 1887, and the shadows agree. |
| DX · Mill Street east, along the Yesler-Leary Building | 1886 | 1887.8 | 1886.9 | The library has 1886 to 1887. |
| DY · The Yesler-Leary Building and Front Street | 1884 | 1888.5 | 1886.5 | The museum has about 1886. |
| DZ · Mill Street west, the day before the fire | 1889.42 | 1889.43 | 1889.42 | The library has June 5, 1889, the day before the fire. |
| EA · Mill Street east from the railroad | 1887.3 | 1888.5 | 1887.7 | The Occidental Hotel is being carried on to Second Street, with scaffolds on Mill Street. Dorpat and Ron Edge have about 1887. A note on the back has the day before the fire, which the scaffolds rule out. |
| EB · The first street car | 1884.7 | 1884.99 | 1884.75 | The first horse cars, with the mayor. The library has the fall of 1884. |
| EC · The turntable of the cable cars | 1888 | 1889.43 | 1889.3 | A cable car and the turntable are on Front Street, and the line opened in March 1889. The building burnt on 6 June. 1888 is lettered on the print, and Dorpat follows it for the turntable. |
| ED · Mill Street in deep snow | 1884.08 | 1885.2 | 1884.97 | Winter of 1884 to 1885 is lettered in the album of Prosch, who lived in the town. The library has February 1884. The hotel is finished in it, which favours the album. |
| EE · The ruins of the Yesler-Leary Building | 1889.43 | 1889.5 | 1889.45 | After the fire of June 6, 1889. The museum has June 1889. |
| EF · The Stetson and Post Block | 1883.5 | 1888.9 | 1884.69 | David Judkins came to Seattle in 1883, and Dorpat has it soon after that. The vines have grown up two of the porches, so it is some years after the houses were built in 1881. The month is by the shadows. The year is a guess. |
| EG · The Stetson and Post Block from Marion Street | 1882.4 | 1888.9 | 1884.6 | Dorpat puts it at about 1884, near the time of EF. The vines are about as high as there. |
| EH · The second house of the Stetson and Post Block | 1883.5 | 1888.9 | 1885.68 | The library has the same plate, by Judkins, and dates it 1883 to 1888. The month is by the shadows. The year within these is a guess. |
| EI · The Stetson and Post Block with its shops | 1890.95 | 1899.9 | 1893.4 | The museum has about 1895, and a note on the back has the 1890s. The shops before the houses are on the map of 1893, and wires of the electric cars hang over the street. The timeline ends in 1893 and shows that year. |
| EJ · Third Avenue, the Horton home with a family on the veranda | 1883.4 | 1887.7 | 1885.5 | By Theodore Peiser, who came in 1883. The museum has about 1885. The lot of 1220 Third is still a garden, and the trees are in leaf. The library says probably 1875. |
| EK · Newell’s mill in South Seattle | 1901.9 | 1903.9 | 1902.4 | Plate 2788 of Asahel Curtis. His plate 1771 is of the end of 1901 or of 1902, 3042 and 3045 are of about 1902 and 4252 is of about 1904. The library says circa 1907. The planing mill is shorter than on the map of 1904. |
| EL · Bay View Brewery and the trestle, from Beacon Hill | 1901.2 | 1902.0 | 1901.8 | The library has 1901 and the photographer number 618. The South Canal got its water in February 1901, and the hill beside the brewery was washed down from 14 November. The flume and the trestle stand, and no earth lies in the bay yet. The month is a guess. |
| EM · Tide flats north of the Bay View Brewery | 1901.9 | 1902.6 | 1902.1 | The library has 1901 and the plate is number 1771. Earth from the hill lies north of the brewery, and the washing began there on 14 November 1901. So wide a fill took some weeks or months. The trestle reaches farther north than in EL. The month is a guess. |
| EN · A beer wagon at the Bay View Brewery | 1894.0 | 1901.5 | 1900.2 | The museum has about 1900. An electric car stands on Grant Street, and the shed beside the wagon is gone in EL of 1901. |
| EO · King County Court House, new | 1882.0 | 1883.06 | 1882.95 | Noon near midwinter by the shadows of the tower and the porch. The court house is new and half as deep as later. The museum names J. C. Haines and 1882. The library says about 1885 for a copy by Asahel Curtis. By 1886 or 1887 the house was half as long again. |
| EP · City Hall and the police station, from Yesler and Occidental | 1891.4 | 1899.3 | 1895.3 | The new court house stands on the hill, which opened in 1891. The police station has a round hood over its steps, and in EQ of July 1899 a gable stands there. Dorpat gives no date. The year is a guess. |
| EQ · Fourth of July at City Hall, the police in line | 1899.503 | 1899.506 | 1899.504 | Independence Day of 1899. A note on the print says 1898, but Dorpat found the float in the report of the Seattle Times of 5 July 1899, which gave it a second prize. |
| ER · City Hall and the Yesler mansion, across Third | 1896.5 | 1899.95 | 1899.35 | The gallery beside the porch still ends at the second window, as in EQ of July 1899, and it is longer in ES of 1900 at the latest. The Yesler mansion stands, which burned on 1 January 1901. The trees are in leaf. The year is a guess. |
| ES · City Hall, the Katzenjammer Castle | 1899.51 | 1900.95 | 1900.3 | By Anders Wilse, who worked in Seattle from 1897 to 1900. The stable has a second floor, which it does not have in EQ of July 1899. The month is a guess. |
| ET · City Hall and the police station, from above | 1901.2 | 1903.5 | 1902.5 | The rooms on the stable are not there in a picture that the library dates 1901, and the lot of the Yesler mansion is empty. The museum says about 1900. The map of 1905 has the rooms. The year is a guess. |
| IA · Belltown from the brow of Denny Hill | 1882.5 | 1882.85 | 1882.73 | Watkins 5226, the plate before BE, with the same ship at the same wharf. |
| IB · Belltown and Denny Hill from the water | 1879.6 | 1882.5 | 1881 | The library writes probably 1880. A house stands at Front and Pine that Peterson’s view of 1878 does not have, and the coal wharf at Pike has lost its deck. |
| IM · Union Street and the University over Louch’s grocery | 1888.28 | 1889.3 | 1888.6 | Hams of 1888 on the mount. The first Central School has burned and the brick one is not up. The trees are in leaf. |
| IN · From the cupola of the University to the hospital and the school | 1887.1 | 1888.27 | 1887.85 | 1887 on the back. The hospital has its tower and the wooden school still stands. The trees have no leaves. |

**Weak dates.** BD, BF and BG, BK, BL, BM (1865 or 1868), BU, BV and CB, BW, CR and CT: the year within the range is a guess. CZ and DA are set to the summer of 1891, soon after the court house opened. Viewfinder has June 1892 without a source. CD, CF and CJ rest on captions.

**After the map of 1893.** DQ and EI are probably, and CY, DD, DL and DP certainly, later than the map. CY dates the end of eight sheds and houses on Denny Hill, whose ground is empty in it. The others date no building. DD and DP open in 1894, an early one of their possible years.

**Where the captions disagree.** CC is 1885 at the library, but the hospital tower of 1887 stands. CI is lettered 1884, but has the horse cars of September 1884 and leaves on the trees. CL is about 1886 for Dorpat, with the same tower. CQ is called 1891 in Viewfinder, but the dock burned in 1889. CS is 1885 for Prosch, and another print is lettered 4 July 1887. EA has the day before the fire of 1889 on its back, and the scaffolds of the Occidental Hotel are of about 1887. EC is lettered 1888, but has the cable cars of March 1889. ED is of February 1884 at the library, and the finished hotel favours the winter after it.
