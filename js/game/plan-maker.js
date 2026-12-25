"use strict";
/* =====================================================================
   📐 The drawings: what the people of the town ask a robot to build
   ---------------------------------------------------------------------
   THE PROGRAM COMES FIRST, as on the daily board (daygen.js). A drawing is
   what a short program leaves on the grass, so every one of them can be
   built, and whoever ordered it knows in how few blocks. (plans.js is the
   game round it: the site, the robot that builds, the materials.)

   LIST is the ones that are met first, in their order, from a row of flowers
   to a castle's court. Some were written by hand, the rest came out of `make`
   below and were picked by eye. NO DRAWING IN IT IS BUILT BY THE PROGRAM OF
   AN EARLIER ONE, not even with its numbers changed, turned round or in
   other pieces. A program that gathers is written once and works for ever;
   here the next drawing always asks for the next idea, and that is the whole
   reason for this. It does not hold by itself: of the first list, looked over
   by eye and tried half a million times, one drawing in ten was an earlier one
   with other numbers. So a drawing that joins goes through
   scripts/plan-check.js first, which tries every number there is.
   ADD AT THE END ONLY: a save remembers a drawing by its place. After the
   last one `make` goes on for as long as anybody plays.

   How one is written: `program~pieces~what it is`, a letter a piece (PC).
     a … f      build piece 1 … 6        m r l     move, turn right, turn left
     R4(…)      repeat                   {house}   a drawing of LIST, as one block
     I…(…)(…)   if, and its else
   The outermost loop counts i, the one inside it j, then k. A count is a
   number, or i, i+1, i-1, 7-i, i*2. A question is i%2 (it divides by 2), i+j
   (their sum is even), i=j, i<j, i=3; joined by | any of them, by & all.
   The robot starts at (0,0) facing east and lays each piece UNDER itself. A
   later piece on a tile takes the place of the one that was there.
   ===================================================================== */
const CC_PLANS=(function(){
const PC={w:"wall",r:"roof",d:"door",o:"window",g:"glass",n:"awning",b:"roofBlue",e:"roofGreen",v:"roofPurple",s:"sign",l:"well",a:"stall",
  p:"path",f:"floor",u:"rug",t:"tree",h:"bush",F:"flower",P:"planter",
  x:"fence",L:"lamp",O:"fountain",G:"gem",B:"bench",T:"table",R:"barrel",c:"crate",m:"mailbox",S:"statue",A:"flag",C:"campfire"};
const LIST=(`
R5(am)~F~bed R4(ambm)~hF~hedge R4(R3(am)r)~F~garden R3(am)rmrmbmcmd~rodw~house {house}lmlR3(am)~F~houseg R6(amrml)~p~path R3({house}rmrR4(m))~~street
R4(bR5(ma)mr)~wA~fort R4(R2(am)r)mrmbl~pl~well R3(am)rmrmbmcmb~ngd~shop R4(R4(ambrml)r)~Fh~garden bR4(mmarrmml)~BC~fire R9(am)lmlmR5(bmm)~pL~path
arR2(mb)mc~vod~tower R4(R4(amm)r)~LF~park R3({shop}rmrR3(m)am)~L~shops bR4(R3(ma)rrR3(m)l)~pO~square R3(R4(R4(m)ar)R3(m))~hF~garden
{tower}lmR3(am)lR3(m)r{tower}~w~castle R4(R4(ambm)r)~ph~path R3(ambm)rmmrmR6(cm)~acp~market R3(R6(am)rrR6(m)lmml)~F~field R3(R4(R2(am)r)R3(m))~xF~yard
R4(R6(am)r)R3(m)rR6(m)b~wd~courtyard R4(R3(amlmr)r)~tL~orchard R6(brmambrrmmrm)~fx~walk R4(R8(am)r)R3(mrml){house}~x~farm R4(bmR4(am)rrmr)~xhF~garden
R4(R5(mraml)r)~FP~bed R5(Ri(amam)r)~h~maze R3(R4(R2(bmm)r)R2(m))~LF~bed R4(R4(am)bmR3(am)l)~xLO~garden R4(R4(mb)rrR4(m)l)~xL~park R5(Ri(am)rrRi(m)lml)~h~hedge
R2(R3(bm)rR4(bm)r)~ph~park R3(bmambrrmmlmml)~TB~feast R3({house}rmrR4(m))rmmrmmR11(am)~p~street R3(R4(ambml)R2(m))~xh~hedge R2(R4(amm)rR4(am)r)~pF~square
R4(bR5(ma)mr)R3(m)rR6(m)c~wAd~fort R4(R4(R2(mrbml)r)r)~PF~garden cR4(mR3(mb)rrR4(m)l)~hFO~garden R4(R2(Ri(am)rrRi(m))rml)b~hR~bigtree
R4(R4(bmR2(am)l)r)~xLO~yard R2(R4(R2(ambm)r)R5(m))~pL~path R4(R3(am)mR2(am)r)R3(m)rR3(m)b~hO~park R3(R4(bmR3(am)r)R3(m))~hP~park R4(brmamblmlmamrm)~pt~avenue
R2(R3(am)lR3(ambm)l)~xh~garden R2(R4(bm)rbmR4(am)r)~pP~garden R4(clmRi(bm)arrRi(m)mlm)~vod~towers R3(R4(R2(mraml)r)R2(m))~tB~orchard
R4(R2(am)R3(amrml)r)~FL~garden R5(R5(Ii<j(a)(b)m)rrR5(m)lml)~upF~dance R3(R4(R2(amrml)r)R3(m))~Lh~square R4(R6(bm)rR4(m)rR5(m)r)~xL~square
R3(R3({house}rmrR4(m))rR3(m)rR12(m)rr)~~hood R4(R2(R2(am)rR2(am)l)l)~hF~park R4(amrbmlR3(am)l)~pF~path R2(R4(am)rR2(am)rR4(am)lR2(am)l)~p~path
R4(R2(Ri(am)rrRi(m))rml)~xh~garden R3(R3(ambm)rmrmR3(ambm)lmlm)~pu~dance R4(R6(mraml)rrmr)~pP~path R4(bmramrR6(bm)r)~xhF~garden R4(amrmlamlmr)~h~hedge
R3(R2(amlR5(am)l)R4(m))~xF~garden R4(R3(amrbml)aml)~wA~fort R4(R8(am)r)R2(mrml)R4(R4(bm)r)~hF~garden R4(amR3(amrbml)r)~pL~square
R4(R4(R2(amrbml)r)r)~hP~garden R2({tower}lmR3(am)lR3(m)r){tower}~w~castle R2(R5(am)lbmR4(am)l)~xhF~garden R2(R3(amm)rR3(ambm)r)~ph~garden
R3(R4(R3(ma)rrR3(m)l)R2(m))~xF~yard R3(am)rmrmbmcmblmlcmdmc~bowd~tallhouse R4(R4(R2(m)bR3(amm)r)R7(m)r)~xL~yard R4(R2(amrml)R3(amm)l)~PF~garden
R7(Ri(am)r)~p~maze R4(R5(mraml)rrR3(m)r)~xF~yard R4(R4(bmR4(am)rrml)l)~hPC~garden R4(amramrR3(amm)r)~LF~square R3({shop}rmrR4(m))rmmrmmR11(am)~p~shops
R2(R2(R3(am)lR6(am)l)R5(m))~hP~hedge R4(R7(am)r)mrmmlR2(R6(bm)rrR6(m)lmml)~xF~garden R3(R2(amrR3(amm)r)R3(m))~pL~path R4(bmlR3(amm)lamr)~tF~orchard
bR4(R3(mrmla)rrR3(mrml)r)~hS~square R4(R4(bmrR2(m)lbmr)r)~xh~park R4(R4(bm)rR2(am)rR3(m)r)~hF~bed R3(R4(Ri+1(am)r)R2(mrml))~pP~path
R8(R8(Ii=j(a)(b)m)rrR8(m)lml)~upF~dance R4(R2(bmrR4(am)r)R5(m)r)~puF~square R2(bmR6(am)rR4(bmm)r)~hL~park R4(R2(mraml)R2(am)r)~pPl~square
R3(R6(am)rmrmR6(bm)lmlm)~fu~carpet R2(R4(R3(bm)rrR3(m)l)R5(m))~hL~square R4(R2(amrbml)R2(am)l)~wA~fort R8(R8(Ii=4(a)(b)m)rrR8(m)lml)~fup~dance
R4(R4(amm)ramrbmr)~tB~park R4(R2(R3(amm)ramr)R6(m)r)~pLS~path R4(R3(ma)rrR3(m)rrR2(mrmlb)rrR2(mrml)r)~LF~square R3(R4(R2(amrbml)r)R2(m))~ph~garden
R4(R5(am)R2(amrbml)r)~wL~fort R2(R2({house}rmrR6(m))rR5(m)rR12(m)rr)R4(m)lR7(m)a~O~villsq R2(R3(ambm)rR2(ambm)r)~xh~garden R2(R4(R2(amlmr)amr)R5(m))~FP~garden
R4(R2(am)rR2(amm)rR4(m)r)~hPC~garden R7(R7(Ii=4|j=4(a)(b)m)rrR7(m)lml)~pF~garden R7(R7(Ii%2&j%2(a)(b)m)rrR7(m)lml)~Lp~square R3({tall}lmmrmm)~~row
R4(R2(R3(m)rR3(amrml)r)l)~hL~park R5(R5(Ij%2(a)(b)m)rrR5(m)lml)~fpF~carpet R4(R2(Ri(am)rrRi(m))rml)R3(R2(R4-i(am)rrR4-i(m))rml)~F~garden
R2(bmR5(am)rbmR4(am)r)~xL~yard R3(R4(R2(mraml)R3(m)l)R2(m))~tL~orchard R3({house}rmrR4(m))rmmrmmR11(am)lmlmR3({house}rmrR4(m))~p~street
R4(R2(amm)R2(amrbml)r)~ph~garden R3(R2(R4(am)lR3(amm)l)R2(m))~pP~path R5(R5(Ij=1|j=5(a)(b)m)rrR5(m)lml)~fpF~dance R4(R3(amrml)R2(ambm)l)~xh~garden
R4(amlR3(ambm)lamr)~pLS~park R4(bmlamlbmR5(am)l)~hL~park R7(R7(Ii%3|j%3(a)(b)m)rrR7(m)lml)~pF~field R3(R2(bmlbmR4(am)l)R3(m))~pFO~path
R6(R6(Ii=1|i=6(a)(Ij=1|j=6(a)(b))m)rrR6(m)lml)~hF~field R4(R2(R5(amrml)lR6(m)l)r)~tB~orchard R2(R4(amm)rmmrmR4(amm)lmmlm)~t~orchard
R4(R5(bm)lR5(m)lR2(bmm)l)~pL~square R8(R6(Ii=j(a)(Ii<j(b))m)rrR6(m)lml)~hP~garden R3(R2(am)rR2(am)lR2(am)lR2(am)r)~p~path R4(R3(bm)rR2(bm)rR3(bm)l)~hP~bed
R3(R4(R2(m)aR2(bmm)l)R2(m))~tB~park R2(R5(R2(Rj(am)rrRj(m))rml))~pF~path R3(R3(bmambm)rrR9(m)lmml)~LB~park R4(R3(amrbml)R2(amm)l)~hF~park
R9(R5(Ii+j(a)m)rrR5(m)lml)~Lh~park R5(R7(Ii=1|i=5(a)(Ii=3|j=4(b))m)rrR7(m)lml)~xh~yard R2(R6(am)rR5(am)r)R2(mrml){house}~x~cottage
R4(bmrbmrbmR6(am)r)~pP~garden R4(R2(R5(am)rbmR4(am)r)r)~hP~hedge R7(R9(Ii+j|i=4(a)m)rrR9(m)lml)~PF~garden R4(R6(am)r)R2(mrml)bmmbrmmrR3(bm)~pL~robot
R4(R3(ambm)ramrbmr)~hFO~park R4(R4(amrR3(am)raml)r)~hF~garden R9(R9(Ii%3|j%3(a)m)rrR9(m)lml)~xh~yard R2(R5(am)rrR5(m)lml)bmcmdmcmb~rwod~bighouse
R4(R3(am)rR6(bm)rR3(am)r)~pL~path R7(R7(Ij=1|j=7(a)(Ii%2|j%2(b))m)rrR7(m)lml)~xh~maze R4(R3(am)rbmR2(am)ramr)~xhF~garden
R8(R8(Ii=1|i=8(a)(Ij%3(b)(c))m)rrR8(m)lml)~phF~garden R4(R4(ambm)ramramr)~ph~garden R4(R4(R2(amrml)rrR4(m)r)l)~tB~grove
R7(R7(Ii=4|j=4(a)(Ij%2(b))m)rrR7(m)lml)~hL~garden R4(amrbmlR3(amrml)l)~tBO~orchard R4(R4(R2(amm)ramrR3(m)r)r)~FP~garden
R7(R7(Ii=1|i=7(a)(Ij%2(b))m)rrR7(m)lml)~pP~garden R4(R5(m)arR3(ambm)ramr)~pL~square R4(R2(R4(amm)rR3(m)ar)R6(m)r)~tL~orchard
R4(R2(am)rR3(amm)rR2(am)r)~hP~hedge R7(R7(Ii+j(a)(b)m)rrR7(m)lml)~hFp~park R4(R3(m)rbmR2(am)rR4(am)r)~upF~carpet R4(R2(R2(am)rR2(mraml)l)r)~LF~square
R2(R4(R4(mraml)rrmr)R5(m))~xL~garden R5(R7(Ij=1|j=7(Ii<j(a)(b))(c)m)rrR7(m)lml)~uph~park R4(R3(amm)lR2(am)rR2(am)l)~hL~hedge
R4(R4(bmR2(am)rrml)R8(m)r)~pP~garden R9(R9(Ij=5(a)(Ii=5|j=5(b)(c))m)rrR9(m)lml)~fpF~garden R3(R2(R3(ambm)rR3(am)r)R2(m))~pL~square
R4(R2(ambm)R2(amrbml)r)~hF~park R4(aR4(R2(mb)rrR2(m)l)R5(m)r)~wA~square R3(R2(Ri(ambm)rrRi(mm))rml)~xF~bed R4(R2(am)rR2(amm)lR2(amm)r)~tB~grove
R3(R2(R2(amm)rR4(amm)r)R3(m))~pP~square R4(R2(R5(amrml)lR5(m)bl)r)~LF~square R4(R3(mraml)ramrR5(am)r)~hP~hedge R2(R2(R4(am)lR3(ambm)l)R6(m))~xh~yard
R4(amlR3(am)rR2(mraml)r)~pL~path R4(bmrbmR2(am)lR3(am)r)~hLS~garden R4(R3(am)lR3(am)lR2(ambm)l)~fup~dance
R9(R5(Ii=1|i=9(a)(Ij=1|j=5(b)(c))m)rrR5(m)lml)~fph~park R3(R2(R6(bm)lbmR6(am)l)R2(m))~ph~garden R4(R3(bm)rbmR3(am)rR3(m)ar)~upF~dance
R4(R2(bmR2(am)rR3(am)r)R8(m)r)~xhF~yard R9(R7(Ii+j(a)(Ii=1|i=9(b))m)rrR7(m)lml)~hL~park R4(R3(m)rR4(mraml)rR3(am)r)~pF~square
R4(amrR6(mraml)lR6(am)r)~tBO~orchard R4(bmrR4(am)rR4(amrml)r)~hP~garden R9(R9(Ii%3(a)(Ij=5(b))m)rrR9(m)lml)~tL~orchard R4(R2(R2(bm)rR2(amrbml)r)r)~fup~dance
R4(amlR3(amrbml)lamr)~xL~yard R3(R2(R2(amm)rR2(ambm)r)R2(m))~hF~hedge R7(R7(Ii%2(a)(Ij=1|j=7(b))m)rrR7(m)lml)~pL~path R4(R2(mraml)rR4(bm)raml)~xF~garden
R4(R5(m)lR3(am)rR4(mrbml)l)~tB~park R7(R7(Ii+j|i=4(a)(b)m)rrR7(m)lml)~fpF~carpet R4(R2(R6(amrml)ramr)R7(m)r)~hP~garden R4(R2(ambm)rR3(amm)rR6(m)r)~hL~park
R7(R7(Ii=4|j=4(a)(Ii<j(b)(c))m)rrR7(m)lml)~hFp~garden R2(R2(R2(ambm)rR3(amm)r)R6(m))~xh~yard R4(R2(ambm)lR2(am)rR2(am)l)~ph~path
R4(R2(R2(m)rR2(amrbml)r)r)~Fhp~bed R4(R3(bm)lR3(bm)lbmR4(am)l)~Fhp~field R7(R7(Ii%2(a)(Ii%2|j%2(b))m)rrR7(m)lml)~xL~yard
R3(R4(R4(amlmr)rrR4(m)l)R3(m))~PF~garden R4(R5(am)rbmR4(am)rR3(am)r)~xF~garden R6(R6(Ii%3(a)(Ii%2(b))m)rrR6(m)lml)~xF~garden
R2(R3(R2(Rj*2(am)rrRj*2(m))rml))~hF~hedge R4(R2(bm)lbmR4(am)lR2(bm)r)~xh~hedge R7(R7(Ii=4(a)(Ii%2|j%2(b)(c))m)rrR7(m)lml)~hFp~garden
R4(R2(R3(amrml)rR3(m)ar)R8(m)r)~Lh~square R4(R4(R1(mb)marrR2(m)l)R5(m)r)~pFO~square R5(R7(Ij%2(a)(Ij=1|j=7(b))m)rrR7(m)lml)~hF~garden
R4(R4(am)lR3(am)rbmR2(am)l)~xF~yard R2(R4(R2(Rj+1(am)rrRj+1(m))rml))~hF~hedge R9(R9(Ii=1|i=9(a)(Ii%3(b))m)rrR9(m)lml)~pL~path
R4(R3(amm)rR4(ambm)rR6(m)r)~pP~park R4(R4(R3(amrbml)rrR3(m)r)r)~upF~carpet R7(R9(Ii=1|i=7(a)(Ij=1|j=9(a)(Ii%3(b)))m)rrR9(m)lml)~ph~park
R8(R8(Ii+j(a)(Ij%2(b)(c))m)rrR8(m)lml)~fup~dance R4(R6(am)rR2(bm)rbmR5(am)r)~xL~garden R4(R4(R2(amlmr)R3(am)r)R5(m)r)~pF~path
R9(R9(Ii%2&j%2(a)(Ii=5(b))m)rrR9(m)lml)~hL~garden R7(R7(Ii=4(a)(Ii+j(b))m)rrR7(m)lml)~FP~garden
R6(R6(Ii=1|i=6(a)(Ij=1|j=6(a)(b))m)rrR6(m)lml)lmrR3(m)c~wfd~room R4(R4(amm)r)R2(mrml)R4(R2(am)r)~tB~orchard R8(R8(Ii%3|j%3(a)(Ii=j(b))m)rrR8(m)lml)~pP~path
R4(R3(bm)rR3(amrml)ramr)~tLO~square R4(R2(R6(amrml)rR2(m)r)R9(m)r)~xL~yard R2(R6(amrml)lR3(amrbml)l)~pP~garden
R9(R9(Ii=1|i=9(a)(Ii%2&j%2(b))m)rrR9(m)lml)~xL~yard R4(R4(R2(amlmr)rR5(m)rR2(m)l)l)~tL~grove R2(R4(amrbml)rR4(amrml)r)~xL~yard
R7(R7(Ii%2&j%2(Ij=4(a)(b))(c)m)rrR7(m)lml)~Fhp~square R4(R3(amrbml)lR3(am)laml)~hFp~field R4(R4(bmm)r)R2(mrml)R4(R3(am)r)~PF~garden
R8(R8(Ii+j(a)(Ii=4|j=4(b))m)rrR8(m)lml)~pL~path R4(R6(am)lR2(am)lR2(mraml)l)~ph~square R9(R7(Ij=1|j=7(a)(Ii+j(b))m)rrR7(m)lml)~hP~garden
R7(R7(Ii%2|j%2(a)(Ii=1|i=7(b)(Ij=1|j=7(b)))m)rrR7(m)lml)~upF~square R4(R2(m)brbmlR3(amrbml)r)~xL~park R4(R2(R4(amrml)rR4(m)br)R9(m)r)~wA~castle
R7(R7(Ii=4(a)(Ii+j|i=4(b)(c))m)rrR7(m)lml)~Fhp~park R4(R5(am)rR2(mraml)lR3(m)ar)~pF~square R4(R2(bmR3(am)rR4(amm)r)R8(m)r)~hLS~garden
R4(R4(am)lR4(m)blR4(amlmr)l)~xF~yard R9(R9(Ii%3(a)(Ii%2&j%2(b))m)rrR9(m)lml)~pP~path R2(R2(bmR4(am)lbmR6(am)l)R5(m))~wL~fort R4(R2(amrbml)R3(amrbml)l)~hL~park
R9(R5(Ii=5(Ii+j(a)(b))(c)m)rrR5(m)lml)~uph~carpet R4(R3(mraml)rR2(am)rR6(am)r)~pF~path R2(R2(R2(ambm)rR3(ambm)r)R5(m))~hF~maze
R9(R5(Ii%3(Ii%2(a)(b))(c)m)rrR5(m)lml)~uph~park R4(R2(ambm)ramrR2(ambm)l)~xh~yard R8(R8(Ij%2(Ij=4(a)(b))(c)m)rrR8(m)lml)~hFP~field
R4(R4(bmrR2(amrml)raml)r)~hL~hedge R4(R5(amrml)lR5(m)alR5(bm)l)~xF~garden R5(R5(Ii%2(a)(Ii=3(b)(c))m)rrR5(m)lml)~fuF~park
R3(R4(R4(amrbml)rrR4(m)r)R2(m))~fpF~square R7(R7(Ii=4|j=4(a)(Ii%3(b)(c))m)rrR7(m)lml)~fup~square R4(bmR4(am)lbmR5(am)lR6(m)l)~hFO~hedge
R4(R3(amrbml)lamlR6(am)r)~pF~garden R7(R7(Ii=4|j=4(a)(Ii=1|i=7(b)(c))m)rrR7(m)lml)~hFP~field R4(aR4(R1(ma)mbrrR2(m)l)R5(m)r)~tLO~orchard
R4(R4(amm)rR5(am)rbmR4(am)r)~hL~park R5(R5(Ii=3|j=3(Ii%2(a)(b))(c)m)rrR5(m)lml)~hFp~square R3(R4(R2(ambm)ramramr)R3(m))~xh~yard
R3(R4(R2(am)rR2(am)lR2(am)r)R2(m))~pL~square R5(R7(Ij%3(a)(Ii=3|j=4(b)(c))m)rrR7(m)lml)~fuF~garden R4(R2(R3(ambm)rR4(amm)r)R6(m)r)~hP~park
R4(R3(m)arbmR2(am)rR2(ambm)r)~upF~dance R4(R4(R5(mraml)rrR3(m)r)R7(m)r)~xL~garden R2(R4(R2(R5-j(am)rrR5-j(m))rml)rr)~pP~path
R2(R4(R2(am)rR5(am)rR2(am)r)R5(m))~hL~maze R2(R3(amrbml)rR4(amrbml)r)~xF~yard R7(R7(Ii=1|i=7(a)(Ij=1|j=7(a)(Ii=4|j=4(b)(c)))m)rrR7(m)lml)~xph~field
R4(cR4(R1(ma)mbrrR2(m)l)R2(m)rl)~pFl~bed R7(R5(Ij%2(Ii=4|j=3(a)(b))(c)m)rrR5(m)lml)~uph~garden R4(R2(am)rR3(amm)lR3(amlmr)r)~PF~garden
R4(R4(amm)r)R1(mrml)R4(R3(amm)r)~LF~square R8(R8(Ii%3(a)(Ii=1|i=8(b)(c))m)rrR8(m)lml)~uph~garden R4(amrbmR6(am)rR3(amrml)r)~xF~yard
R4(R4(amm)r)R2(mrml)R4(R4(bmm)r)~tB~park R8(R8(Ii=1|i=8(Ij=4(a)(b))(Ij=1|j=8(Ij=4(a)(b))(c))m)rrR8(m)lml)~uph~garden R4(R6(amrml)rR2(m)arR3(bmm)r)~PF~bed
R4(R3(ambm)r)R1(mrml)R4(R3(bm)r)~hF~garden R8(R8(Ii%3|j%3(Ii+j(a)(b))(c)m)rrR8(m)lml)~pFh~park R4(R6(m)blR3(amm)lR5(mrbml)l)~LF~bed
R4(R3(amrml)lbmR2(am)laml)~pLS~path R6(R8(Ii%3|j%3(Ij=1|j=8(a)(b))(c)m)rrR8(m)lml)~fph~square R4(bmR4(am)rR2(ambm)rR5(am)r)~hL~hedge
R4(R3(ambm)r)R2(mrml)R4(R3(am)r)~ph~garden R7(R7(Ii%2|j%2(a)(Ii=1&j=1(b)(c))m)rrR7(m)lml)~FhP~field R6(R6(Ii%2(Ij=1|j=6(a)(b))(c)m)rrR6(m)lml)~fpF~garden
R4(bmR6(am)r)R2(mrml)R4(R2(bm)r)~hP~maze R9(R7(Ij%2(a)(Ii=1|i=9(b)(c))m)rrR7(m)lml)~fph~square R4(R4(am)rR3(ambm)rR3(ambm)r)~xF~garden
R4(R4(R2(ambm)rR2(m)arR2(m)br)r)~hL~park R8(R8(Ii%2(Ii=1|i=8(a)(Ij=1|j=8(a)(b)))(c)m)rrR8(m)lml)~fph~square R4(bmR6(am)rR4(bm)rbmR6(am)r)~wA~castle
R4(bmR6(am)r)R1(mrml)R4(R6(am)r)~pL~path R7(R7(Ii%3(a)(Ii=1|i=7(b)(Ij=1|j=7(b)(c)))m)rrR7(m)lml)~uph~park R4(R3(ambm)rR5(am)rR3(ambm)r)~hF~garden
R7(R9(Ii+j(a)(Ii=4|j=5(b)(c))m)rrR9(m)lml)~puh~square R4(R2(bmR5(am)rbmR6(am)r)R6(m)r)~ph~garden R4(R2(m)rR4(ambm)rR4(mrbml)r)~wL~square
R7(R7(Ii+j|i=4(a)(Ii=4|j=4(b)(c))m)rrR7(m)lml)~uph~carpet R4(R5(am)rbmR6(am)rbmR4(am)r)~xh~yard R4(R4(R3(am)rR3(m)rR4(mraml)r)r)~pP~path
R5(R7(Ii+j|i=3(a)(Ij=1|j=7(b)(c))m)rrR7(m)lml)~fuF~garden R4(R4(amm)rR3(ambm)rR4(amm)r)~tBO~orchard R3(R2(R2(mrbml)rR4(ambm)r)R3(m))~hL~park
R4(R2(bm)rR2(amrbml)lR2(m)ar)~phF~garden R3(R4(Ri*2(Ii%2(a)(b)m)r)lmlmrr)~up~square R9(R9(Ii+j(Ij=1|j=9(a)(b))(c)m)rrR9(m)lml)~phP~field
R4(R4(amrR5(amlmr)rR6(m)ar)r)~hF~park R9(R9(Ii=5|j=5(a)(Ii%3|j%3(b)(c))m)rrR9(m)lml)~uph~park R4(R4(m)arR2(ambm)rR4(amlmr)r)~xL~yard
R9(R5(Ii%3|j%3(a)(Ii=1|i=9(b)(Ij=1|j=5(b)(c)))m)rrR5(m)lml)~fph~dance R4(R2(bm)rR2(bm)rR2(amrbml)r)~xpF~square
R7(R7(Ii=1|i=7(a)(Ij=1|j=7(a)(Ii+j(b)(c)))m)rrR7(m)lml)~pfu~dance R7(R9(Ii+j|i=4(Ii=4|j=5(a)(b))(c)m)rrR9(m)lml)~fph~square
R3(R2(R3(mraml)lR4(amlmr)r)R4(m))~hP~park R7(R7(Ii%2&j%2(a)(Ii%3|j%3(b))m)rrR7(m)lml)~hL~park R4(R3(bmm)rbmR6(am)rbmR6(am)r)~xF~yard
R4(R4(R2(bm)rR2(amrbml)rR2(m)r)r)~phO~park R9(R9(Ii+j&i%2(a)(Ii=1|i=9(b)(Ij=1|j=9(b)))m)rrR9(m)lml)~xL~square R4(R4(ambm)lbmR3(am)lbmR3(am)l)~hLS~park
R8(R8(Ii+j(a)(Ii%3|j%3(b))m)rrR8(m)lml)~hL~hedge R4(bmR6(am)r)R3(mrml)R4(bmamr)~xL~garden
R9(R9(Ii=1|i=9(a)(Ij=1|j=9(a)(Ii+j|i=5(b)(c)))m)rrR9(m)lml)~uph~carpet R3(R2(R5(mrbml)lR6(amlmr)r)R4(m))~wL~castle
R9(R7(Ii+j&i%2(a)(Ii=1|i=9(b)(c))m)rrR7(m)lml)~FhP~field R4(R4(mb)rmarrmmarrmrR4(m)l)~wA~square R9(R9(Ii%3(a)(Ii+j(b)(c))m)rrR9(m)lml)~uph~park
R4(R2(amlmr)lR4(am)rR6(amrml)l)~xF~garden R4(R4(R3(m)arR2(amm)rR3(am)r)R8(m)r)~pF~square R4(R2(m)lR4(amrbml)lR2(amrml)l)~hF~hedge
R4(R2(amlmr)lR4(amrbml)lR4(am)l)~pLS~square R4(R4(R2(mrmla)rrR2(mrml)r)R5(m)r)~tB~grove R4(R5(bm)lR6(amlmr)rR6(amrml)l)~xL~park
R7(R7(Ii%2&j%2(a)(Ii%3|j%3(b)(c))m)rrR7(m)lml)~fup~dance R4(R4(amlmr)rR5(bm)rR4(mrbml)l)~fup~dance R4(bR4(R1(ma)rR2(ma)rrR2(m)rR1(m)l)r)~pP~garden
R8(R8(Ii%3|j%3(a)(Ii%2|j%2(b)(c))m)rrR8(m)lml)~fuF~dance R4(R4(bmR2(am)ramrR3(amlmr)r)r)~xLO~garden R4(R4(amrbml)r)R3(mrml)R4(R2(m)ar)~hP~hedge
R9(R7(Ii=1|i=9(a)(Ij=1|j=7(a)(Ii%2&j%2(b)(c)))m)rrR7(m)lml)~uph~dance R4(R6(bm)rR5(mrbml)lR5(amlmr)r)~fup~square R4(R2(bm)r)R1(mrml)R4(R4(amrbml)r)~xF~garden
R9(R9(Ii=1|i=9(a)(Ij=1|j=9(a)(Ii%2|j%2(b)(c)))m)rrR9(m)lml)~fuF~dance R4(R2(amlmr)lR5(amrml)lR5(am)l)~hF~park R4(R2(R2(amrbml)lR2(amrbml)r)r)~xL~garden
R8(R8(Ii+j(Ii%3|j%3(a)(b))(c)m)rrR8(m)lml)~phP~field R4(bmR6(am)rbmR4(am)rbmR6(am)r)~hL~garden cR4(R3(ma)rmbrrmmbrrmrR3(m)l)~pLO~square
R4(R2(m)lR4(amrbml)rR5(amrml)l)~wA~fort R4(R4(R3(am)rbmR3(am)rR3(bm)r)R8(m)r)~upF~dance R4(R2(mraml)rR3(mraml)rR3(amrml)r)~tLO~grove
R4(R4(amm)rR3(amrml)rR4(amlmr)r)~PF~garden R4(R2(ambm)r)R2(mrml)R4(R4(amrml)r)~hF~hedge R7(R7(Ii+j|i=4(Ii%2|j%2(a)(b))(c)m)rrR7(m)lml)~fph~park
R4(R5(amlmr)r)R3(mrml)R4(amR3(am)l)~xL~garden R9(R9(Ii=1|i=9(Ii+j|i=5(a)(b))(Ij=1|j=9(Ii+j|i=5(a)(b))(c))m)rrR9(m)lml)~xph~field
R4(R2(m)brR4(amrbml)rR2(amrml)l)~hP~garden R4(R2(am)r)R1(mrml)R4(R4(am)bmR3(am)l)~xh~yard R4(R4(amrbml)lR2(m)lR3(amrbml)r)~wL~castle
R4(R6(am)R3(am)r)R3(mrml)R4(bmR3(am)r)~pL~square R4(R3(amrbml)rR4(amlmr)rR6(am)r)~hL~garden R4(R4(R3(amrml)ramrR3(mraml)l)l)~xF~yard
R4(R3(ambm)rR2(amlmr)rR2(amrml)r)~pP~path R4(R5(am)r)R3(mrml)R4(R4(amlmr)rrmr)~hF~maze R4(R2(amm)rR2(amrbml)rR3(amlmr)r)~xL~garden
R4(R2(m)aR4(amm)r)R2(mrml)R4(bmR4(am)r)~ph~garden R4(R3(amlmr)rbmR5(am)rR3(amrml)l)~hP~park R4(R3(amlmr)rR4(ambm)rR3(amrml)r)~wL~castle
R4(R6(bm)r)R1(mrml)R4(R6(mrbml)rrR4(m)r)~xh~garden R4(R4(ambm)rR3(amrml)lR3(amlmr)r)~pP~park R4(R5(amrml)r)R1(mrml)R4(R3(amrbml)r)~wA~fort
R4(R5(amlmr)rR2(ambm)rR4(amrbml)l)~hF~garden R4(R3(amrml)rR5(amrml)rR5(amrml)r)~tF~grove R4(R5(mraml)r)R1(mrml)R4(R4(amrbml)r)~wL~castle
R4(R4(amlmr)rR4(amrbml)lbmR4(am)l)~upF~dance R4(R5(mraml)lR3(ambm)lR5(amlmr)r)~puF~path R4(R3(amrml)rR3(amrml)rR5(mraml)r)~PF~garden
R3(R4(R3(mb)rmbrrmmbrrmrR3(m)l)R2(m))~hL~square R4(R5(mraml)rR5(mraml)rR2(mraml)r)~tB~orchard R4(R3(mrbml)rR5(mraml)rR5(mraml)r)~Fh~garden
R4(R4(mrbml)rR3(amrml)rR4(amrml)r)~pP~path R4(R4(amlmr)lR3(amrbml)lR4(ambm)l)~xF~yard
`).trim().split(/\s+/).map(r=>{const q=r.split("~");return {s:q[0],p:q[1],k:q[2]};});
/* the ones other drawings are made of */
const KNOWN={house:3,shop:9,tower:13,tall:74};

/* ---------------- reading one ---------------- */
const VARS="ijkq";
function read(s){
  let i=0;
  const bad=q=>{throw new Error(q+" at "+i+" in "+s);};
  const upto=ch=>{let n="";while(i<s.length&&s[i]!==ch)n+=s[i++];return n;};
  const inside=d=>{ if(s[i]!=="(")bad("no ("); i++; const l=list(d); if(s[i]!==")")bad("no )"); i++; return l; };
  const count=t=>{
    let m;
    if(/^\d+$/.test(t))return +t;
    if((m=/^([ijk])$/.exec(t)))return [m[1],"",0];
    if((m=/^([ijk])([-+*])(\d+)$/.exec(t)))return [m[1],m[2],+m[3]];
    if((m=/^(\d+)-([ijk])$/.exec(t)))return [m[2],"r",+m[1]];         // 7-i, the number first
    bad("count "+t);
  };
  const ask=t=>{
    const j=t.includes("|")?"|":t.includes("&")?"&":"";
    return {j,l:(j?t.split(j):[t]).map(q=>{
      let m;
      if((m=/^([ijk])%(\d+)$/.exec(q)))return ["%",m[1],+m[2]];
      if((m=/^([ijk])\+([ijk])$/.exec(q)))return ["+",m[1],m[2]];
      if((m=/^([ijk])([=<>!])([ijk]|\d+)$/.exec(q)))return [m[2],m[1],/\d/.test(m[3])?+m[3]:m[3]];
      bad("question "+q);
    })};
  };
  const list=d=>{
    const o=[];
    while(i<s.length&&s[i]!==")"){
      const c=s[i++];
      if(c>="a"&&c<="f")o.push({t:"p",n:c.charCodeAt(0)-97});
      else if(c==="m"||c==="r"||c==="l")o.push({t:c});
      else if(c==="R"){ const n=count(upto("(")); o.push({t:"R",n,v:VARS[d],b:inside(d+1)}); }
      else if(c==="I"){ const q=ask(upto("(")), b=inside(d); o.push({t:"I",q,b,e:s[i]==="("?inside(d):[]}); }
      else if(c==="{"){ o.push({t:"C",n:upto("}")}); i++; }
      else bad("what is "+c);
    }
    return o;
  };
  const l=list(0); if(i<s.length)bad("left over");
  return l;
}
/* what a part of a question asks: one counter by itself, or two together */
const PART={"%":(a,b)=>a%b===0,"+":(a,b)=>(a+b)%2===0,"=":(a,b)=>a===b,"<":(a,b)=>a<b,">":(a,b)=>a>b,"!":(a,b)=>a!==b};
const cntOf=(n,c)=>{
  if(typeof n==="number")return n;
  const v=c[n[0]]||0;
  return n[1]==="+"?v+n[2]:n[1]==="-"?v-n[2]:n[1]==="*"?v*n[2]:n[1]==="r"?n[2]-v:v;
};
/* What it leaves on the grass. `pcs` is what a … f stand for; null when it never ends
   or walks off too far. walk is every tile the robot stood on, in order. */
const DXY=[[0,-1],[1,0],[0,1],[-1,0]], FAR=60;
function run(ast,pcs,cap){
  const at=new Map(), walk=[[0,0]], box=[0,0,0,0];
  let x=0, y=0, d=1, n=0, lost=false;
  const go=(l,c,P)=>{
    for(const b of l){
      if(lost||++n>(cap||6000)){lost=true;return;}
      if(b.t==="p"){ const k=x+","+y; at.delete(k); at.set(k,[x,y,P[b.n]]); }
      else if(b.t==="m"){
        x+=DXY[d][0];y+=DXY[d][1];walk.push([x,y]);
        if(Math.abs(x)>FAR||Math.abs(y)>FAR)lost=true;
        box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],y);
      }
      else if(b.t==="r")d=(d+1)%4;
      else if(b.t==="l")d=(d+3)%4;
      else if(b.t==="R"){ const to=cntOf(b.n,c), was=c[b.v]; for(let i=1;i<=to&&!lost;i++){c[b.v]=i;go(b.b,c,P);} c[b.v]=was; }
      else if(b.t==="I"){
        const one=q=>PART[q[0]](c[q[1]]||0,typeof q[2]==="number"?q[2]:c[q[2]]||0);
        go((b.q.j==="|"?b.q.l.some(one):b.q.l.every(one))?b.b:b.e,c,P);
      }
      else{ const K=known(b.n); go(K.ast,{},K.pcs); }
    }
  };
  go(ast,{},pcs);
  return lost||!at.size?null:{cells:[...at.values()],box,walk,end:[x,y,d]};
}
const pieces=p=>[...p].map(c=>PC[c]);
const got=new Map();
function known(name){
  let K=got.get(name);
  if(!K){ const o=LIST[KNOWN[name]]; got.set(name,K={ast:read(o.s),pcs:pieces(o.p)}); }
  return K;
}
/* a drawing, worked out once */
const seenDraw=new Map();
function draw(o){
  const k=o.s+"~"+o.p; let D=seenDraw.get(k);
  if(!D){
    const ast=read(o.s), R=run(ast,pieces(o.p));
    if(!R)throw new Error("draws nothing: "+k);
    D=Object.assign(R,{ast,size:size(ast)});
    if(seenDraw.size>40)seenDraw.clear();
    seenDraw.set(k,D);
  }
  return D;
}

/* ---------------- the same program in the game's own blocks ----------------
   For the 💡 and for the suite, which runs every one of them on the world's
   own interpreter. A count that is worked out is a 🧮 before the loop, a
   remainder one before the question, "even" two of them. */
function size(l){
  return l.reduce((s,b)=>s+1+(b.t==="R"?size(b.b)+(typeof b.n!=="number"&&b.n[1]?1:0):
    b.t==="I"?size(b.b)+size(b.e)+b.q.l.reduce((q,c)=>q+(c[0]==="%"?1:c[0]==="+"?2:0),0):0),0);
}
const V=n=>({k:"var",name:n}), N=n=>({k:"num",n});
const asks=(l,v)=>l.some(b=>b.t==="R"&&typeof b.n!=="number"&&b.n[0]===v||b.t==="I"&&b.q.l.some(c=>c[1]===v||c[2]===v)||(b.b&&asks(b.b,v))||(b.e&&asks(b.e,v)));
function blocks(l,pcs,fn){
  const out=[];
  for(const b of l){
    if(b.t==="p")out.push({t:"build",opt:pcs[b.n]});
    else if(b.t==="m")out.push({t:"move"});
    else if(b.t==="r"||b.t==="l")out.push({t:b.t==="r"?"turnR":"turnL"});
    else if(b.t==="C")out.push({t:"call",fn:fn(b.n),args:[],outs:[]});
    else if(b.t==="R"){
      let to=b.n;
      if(typeof to!=="number"){
        const [v,op,k]=to;
        if(op){ out.push(op==="r"?{t:"calc",name:"n",a:N(k),op:"-",b:V(v)}:{t:"calc",name:"n",a:V(v),op,b:N(k)}); to="n"; }
        else to=v;
      }
      const body=blocks(b.b,pcs,fn);
      out.push(asks(b.b,b.v)?{t:"countLoop",name:b.v,to:typeof to==="number"?to:V(to),body}:
        typeof to==="number"?{t:"repeat",n:to,body}:{t:"repeat",n:1,src:to,body});
    }
    else{
      const names=["m","w","v"]; let u=0;
      const Q=b.q.l.map(c=>{
        if(c[0]!=="%"&&c[0]!=="+")return {var:c[1],op:c[0]==="!"?"!=":c[0],val:typeof c[2]==="number"?N(c[2]):V(c[2])};
        const m=names[u++];
        if(c[0]==="+")out.push({t:"calc",name:m,a:V(c[1]),op:"+",b:V(c[2])},{t:"calc",name:m,a:V(m),op:"%",b:N(2)});
        else out.push({t:"calc",name:m,a:V(c[1]),op:"%",b:N(c[2])});
        return {var:m,op:"=",val:N(0)};
      });
      out.push({t:"if",cond:Q.length<2?Q[0]:b.q.j==="|"?{or:Q}:{and:Q},body:blocks(b.b,pcs,fn),els:blocks(b.e,pcs,fn)});
    }
  }
  return out;
}
/* as a robot's program is stored (packProg, editor.js) */
function prog(o){
  const ids=[], fn=n=>{let i=ids.indexOf(n);if(i<0)i=ids.push(n)-1;return "ABCDEF"[i];};
  const main=blocks(read(o.s),pieces(o.p),fn);
  if(!ids.length)return main;
  const routines={};
  ids.forEach((n,i)=>{const K=known(n);routines["ABCDEF"[i]]={params:[],name:n,body:blocks(K.ast,K.pcs,fn)};});
  return {main,routines};
}
/* the locks a player has to have open to say it this way (LOCK_NEED, memory.js) */
function locks(o){
  const L=new Set(), look=l=>l.forEach(b=>{
    if(b.t==="R"){ L.add("loops"); if(typeof b.n!=="number"){L.add("vars");if(b.n[1])L.add("calc");} look(b.b); }
    else if(b.t==="I"){
      L.add("logic");L.add("vars"); if(b.q.j)L.add("andor");
      if(b.q.l.some(c=>c[0]==="%"||c[0]==="+"))L.add("calc");
      look(b.b);look(b.e);
    }
  });
  look(read(o.s));
  return [...L];
}

/* ---------------- are two drawings the same one ----------------
   Turned round, seen in a mirror or in other pieces, it is still the same
   program with a turn before it. `id` is the smallest way to write a drawing
   down among its eight; `mir` says it has a mirror line of its own. */
function norm(cells){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const [x,y] of cells){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  return {x0,y0,w:x1-x0+1,h:y1-y0+1,c:cells.map(([x,y,v])=>[x-x0,y-y0,v])};
}
const spell=(n,c)=>n.w+"x"+n.h+":"+c.map(([x,y,v])=>[y*99+x,v]).sort((a,b)=>a[0]-b[0]).map(q=>q.join(".")).join();
function canon(cells){
  const n=norm(cells); let q=n, id=null, mir=false;
  const me=spell(n,n.c);
  for(let f=0;f<2;f++){
    for(let i=0;i<4;i++){
      if(f&&spell(q,q.c)===me)mir=true;
      const m={}; let z=0;
      const k=spell(q,q.c.slice().sort((a,b)=>a[1]-b[1]||a[0]-b[0]).map(([x,y,v])=>[x,y,m[v]||(m[v]=++z)]));
      if(id===null||k<id)id=k;
      const h=q.h; q={w:q.h,h:q.w,c:q.c.map(([x,y,v])=>[h-1-y,x,v])};
    }
    q={w:n.w,h:n.h,c:n.c.map(([x,y,v])=>[n.w-1-x,y,v])};
  }
  return {id,mir,w:n.w,h:n.h};
}
/* a program without its numbers: two of the same shape ask for the same idea */
const shape=l=>l.map(b=>b.t==="p"?"p"+b.n:b.t==="R"?"R"+(typeof b.n==="number"?"#":b.n[0]+b.n[1])+"{"+shape(b.b)+"}":
  b.t==="I"?"I"+b.q.l.map(c=>c[1]+c[0]+(typeof c[2]==="number"?"#":c[2])).join(b.q.j)+"{"+shape(b.b)+"|"+shape(b.e)+"}":b.t==="C"?"{"+b.n+"}":b.t).join("");
/* a drawing as a number, to remember that it was built */
function hash(t){ let h=2166136261; for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619); return h>>>0; }

/* ---------------- a new one, after the last of LIST ----------------
   One figure walked four ways round, arms out of a middle, a field looked over
   tile by tile, or loops that grow. What comes out is kept only when it reads as a
   drawing: not too thin, not a solid block, not walking far outside of
   itself, and with a MIRROR LINE. One that only turns round is a pinwheel, and
   some pinwheels are signs that have no place on a child's grass.
   `not(id)` says a drawing was built before, `old(form)` that a program of this
   form was one of the last. */
function dice(seed){
  let a=seed>>>0;
  return n=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)%n;};
}
const THEME={full:["puF","fpF","pFh","hFp","fup","upF","phF","Fhp","xpF"],line:["xLO","hFO","pLS","phO","xFl","hLS","pPl","hPC","pFO","xhF","tLO","FLS","tBO"]};
const NAME={p:["path","square","park"],h:["garden","hedge","park"],x:["yard","garden"],t:["orchard","grove"],F:["garden","bed"],f:["dance","square"],u:["carpet","dance"]};
function figure(R){
  const pick=l=>l[R(l.length)], ab=()=>R(4)?"a":"b", turn=()=>pick(["r","r","l"]);
  const deep=t=>t.replace(/j/g,"k").replace(/i/g,"j");
  const stroke=()=>{
    const n=2+R(5);
    return pick([()=>`R${n}(${ab()}m)`,()=>`R${n}(${ab()}m)`,()=>`R${2+R(3)}(${ab()}mm)`,()=>`R${n}(amrml)`,()=>`R${2+R(3)}(amrbml)`,()=>`R${2+R(3)}(ambm)`,
      ()=>`bmR${n}(am)`,()=>`${ab()}m`,()=>`R${n}(m)${ab()}`,()=>`R${n}(amlmr)`,()=>`R${n}(mr${ab()}ml)`,()=>`R${n}(m)`])();
  };
  const ring=()=>{
    const s=stroke();
    return pick([()=>`R4(${s}${stroke()}${turn()})`,()=>`R4(${s}${turn()}${stroke()}${turn()}${stroke()}${turn()})`,
      ()=>`R4(${s}rr${pick(["R3(m)","R2(m)","R4(m)","m"])}${turn()})`,()=>`R2(${s}${turn()}${stroke()}${turn()})`])();
  };
  const burst=()=>{
    const k=1+R(4), K=`R${k}(m)`, p=ab(), q=ab();
    const arm=pick([`R${k}(m${p})rr${K}l`,`R${k}(m${p})m${q}rrR${k+1}(m)l`,`${K}rm${q}rrmm${q}rrmr${K}l`,
      `R${k}(mm${p})rrR${k}(mm)l`,`R${k}(mrml${p})rrR${k}(mrml)r`,`mmR${k}(mrml${p})rrR${k}(mrml)mmr`]);
    return pick(["c","c","a","","b"])+`R4(${arm})`;
  };
  const scan=()=>{
    const odd=R(3), h=odd?pick([5,7,7,9]):pick([4,6,8]), w=R(3)?h:odd?pick([5,7,9]):pick([4,6,8]), hm=(h+1)>>1, wm=(w+1)>>1;
    const q=()=>pick(["i%2","j%2","i%3","j%3","i+j","i=j","i<j","i="+hm,"j="+wm,`i=${hm}|j=${wm}`,"i=1|i="+h,"j=1|j="+w,"i%2&j%2","i%2|j%2","i%3|j%3","i=j|i="+hm,"i+j|i="+hm,"i+j&i%2"]);
    const body=pick([()=>`I${q()}(a)(b)`,()=>`I${q()}(a)(b)`,()=>`I${q()}(a)`,()=>`I${q()}(a)(I${q()}(b))`,()=>`I${q()}(a)(I${q()}(b)(c))`,()=>`I${q()}(I${q()}(a)(b))(c)`])();
    return `R${h}(R${w}(${body}m)rrR${w}(m)lml)`;
  };
  const grow=()=>{
    const n=3+R(3), e=pick(["i","i","i*2","i+1",(n+1)+"-i",(n+2)+"-i"]), p=pick(["am","am","amm","ambm"]), back=`R${e}(${p.replace(/[ab]/g,"")})`;
    return pick([()=>`R${n}(R${e}(${p})rr${back}lml)`,()=>`R${n}(R2(R${e}(${p})rr${back})rml)`,()=>`R4(${deep(`R${n}(R${e}(am)rrR${e}(m)lml)`)}${pick(["","m"])}${turn()})`,
      ()=>`R${2+R(2)}(R4(R${pick(["i*2","i*4","i*3"])}(am)r)R${1+R(2)}(lmlmrr))`,()=>`R${2+R(3)}(R4(R${pick(["i*2","i*4"])}(Ii%2(a)(b)m)r)lmlmrr)`,
      ()=>`R4(${deep(`R${n}(R${e}(am)rrR${e}(m)rmr)`)}${turn()})`,()=>`R${n}(R4(R${e}(am)r)${pick(["R2(m)","R3(m)","mrml"])})`,()=>`bR4(m${deep(`R${n}(R${e}(am)rrR${e}(m)rmr)`)}R${n}(m)${turn()})`])();
  };
  const two=()=>{ const f=R(2)?ring():burst(), g=2+R(5); return pick([`R2(${f}R${g+3}(m))`,`R4(${f}R${g+3}(m)r)`,`R3(${f}R${g}(m))`,`R4(${f}${turn()})`]); };
  return pick([ring,ring,burst,burst,scan,grow,grow,two])();
}
/* `not`: is it known already · `old`: was one of this form built a short while ago ·
   `ok`: could it be asked for now (may be left out). null when none was. */
function make(seed,not,old,ok){
  const R=dice(seed), pick=l=>l[R(l.length)];
  for(let i=0;i<6000;i++){
    const s=figure(R), ast=read(s), sz=size(ast);
    if(sz<7||sz>22)continue;
    const D=run(ast,["1","2","3"],900); if(!D||D.cells.length<14||D.cells.length>90)continue;
    const q=canon(D.cells), n=norm(D.cells), fill=D.cells.length/(q.w*q.h), kinds=new Set(D.cells.map(c=>c[2])).size;
    if(q.w>11||q.h>11||q.w<4||q.h<4||!q.mir||fill<.2||(fill>.98&&kinds<2)||D.cells.length/sz<1.2)continue;
    if(D.box[0]<n.x0-3||D.box[1]<n.y0-3||D.box[2]>n.x0+n.w+2||D.box[3]>n.y0+n.h+2)continue;
    if((old&&old(hash(shape(ast))))||not(hash(q.id)))continue;
    const p=pick(fill>.88&&kinds>1?THEME.full:THEME.line), top={};
    for(const c of D.cells)top[c[2]]=(top[c[2]]||0)+1;
    const most=p[+Object.keys(top).sort((a,b)=>top[b]-top[a])[0]-1];
    const o={s,p,k:pick(NAME[most]||["park","square"])};
    if(!ok||ok(o))return o;
  }
  return ok?null:LIST[seed%LIST.length];              // never seen; a drawing again is better than none
}
/* the drawings of LIST as numbers, worked out when they are first asked for */
let ids=null;
function idOf(o){ return hash(canon(draw(o).cells).id); }
function listed(h){ if(!ids)ids=new Set(LIST.map(idOf)); return ids.has(h); }

return {PC,LIST,KNOWN,read,run,draw,prog,size:o=>draw(o).size,locks,norm,canon,shape:o=>shape(read(o.s)),formOf:o=>hash(shape(read(o.s))),idOf,listed,
  make:(seed,has,old,ok)=>make(seed,h=>listed(h)||has(h),old,ok)};
})();
