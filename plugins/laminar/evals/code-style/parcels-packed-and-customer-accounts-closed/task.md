2 changes to the warehouse and the customers of the shop:

- The warehouse now packs each parcel after it is picked and before it is shipped. Add packing a parcel by its id to the warehouse code. A parcel can be shipped only once it is packed, and packed only once it is picked. The packing screen lists the parcels that are picked and not yet packed.
- A customer can close their account, and the customer service can open it again. A customer whose account is closed places no order; `OrderPlacement#checkCustomerMayOrder` rejects them with a reason the caller can show.
- Write the tests you consider right.
